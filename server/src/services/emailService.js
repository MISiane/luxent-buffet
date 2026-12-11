// Sends mail through a small Google Apps Script "mail relay" running on the hotel's
// Gmail account (see docs/confirmation-email-setup.md and docs/apps-script/mail-relay.gs).
// The server posts the message over HTTPS; the script sends it from Gmail. This avoids
// SMTP (blocked on Render's free plan) and avoids Google OAuth app publishing.
//
// Environment variables:
//   MAIL_RELAY_URL     the Apps Script web app address (ends in /exec)
//   MAIL_RELAY_SECRET  must match SECRET in the script
//   EMAIL_FROM_NAME    optional, default "Le Monet Hotel"

const TIMEOUT_MS = 25000 // Apps Script can take a few seconds to wake up
const EMAIL_PATTERN = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/

// An error whose message is safe and useful to show to the admin.
export class EmailError extends Error {
  constructor(userMessage, detail) {
    super(detail || userMessage)
    this.userMessage = userMessage
  }
}

function config() {
  return {
    url: process.env.MAIL_RELAY_URL,
    secret: process.env.MAIL_RELAY_SECRET,
    fromName: process.env.EMAIL_FROM_NAME || 'Le Monet Hotel',
  }
}

export function isEmailConfigured() {
  const c = config()
  return Boolean(c.url && c.secret)
}

// The secret travels in the request, so only allow https (or a local test server).
function assertSafeUrl(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new EmailError('The mail relay address on Render is not a valid web address.')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !local) {
    throw new EmailError('The mail relay address on Render must start with https://.')
  }
  return url
}

const RELAY_ERRORS = {
  unauthorized:
    'The mail relay rejected the secret. Make sure MAIL_RELAY_SECRET on Render matches SECRET in the script.',
  not_set_up:
    'The mail relay script still has its placeholder secret. Set SECRET in the script, then deploy a new version.',
  quota:
    'The daily email limit for this Gmail account has been reached (100 a day on a free account). Try again tomorrow.',
  bad_recipient: "The guest's email address was refused by the mail relay.",
}

export async function sendMail({ to, subject, text, html }) {
  const c = config()
  const url = assertSafeUrl(c.url)
  if (!EMAIL_PATTERN.test(to || '')) {
    throw new EmailError("The guest's email address does not look valid.")
  }

  let res
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Apps Script answers a POST with a redirect to the result; fetch follows it.
      redirect: 'follow',
      body: JSON.stringify({
        secret: c.secret,
        to,
        subject,
        text,
        html,
        fromName: c.fromName,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    throw new EmailError('Could not reach the mail relay (Google Apps Script).', err.message)
  }

  const raw = await res.text()
  let body = null
  try {
    body = JSON.parse(raw)
  } catch {
    // Not JSON: typically a Google sign-in or error page.
  }

  if (!body) {
    throw new EmailError(
      'The mail relay sent an unexpected reply. Check that the script is deployed as a web app open to "Anyone" and that the address on Render ends in /exec.',
      `${res.status} non-JSON reply`
    )
  }

  if (!body.ok) {
    const known = RELAY_ERRORS[body.error]
    if (known) throw new EmailError(known, body.error)
    throw new EmailError(
      'The mail relay hit an error while sending the email.',
      `${body.error || 'unknown'} ${body.detail || ''}`.trim()
    )
  }

  return {}
}
