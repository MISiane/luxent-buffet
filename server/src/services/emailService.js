import { base64Url, buildMimeMessage } from '../utils/mime.js'

// Sends mail through the Gmail API over HTTPS (port 443), signed in as the hotel's
// Gmail account. HTTPS is used on purpose: Render's free plan blocks SMTP ports.
//
// Required environment variables (see docs/confirmation-email-setup.md):
//   GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN
// Optional: EMAIL_FROM_NAME (default "Le Monet Hotel")

const TOKEN_URL = process.env.GMAIL_TOKEN_URL || 'https://oauth2.googleapis.com/token'
const SEND_URL =
  process.env.GMAIL_SEND_URL || 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
const TIMEOUT_MS = 10000

// An error whose message is safe and useful to show to the admin.
export class EmailError extends Error {
  constructor(userMessage, detail) {
    super(detail || userMessage)
    this.userMessage = userMessage
  }
}

function config() {
  return {
    user: process.env.GMAIL_USER,
    clientId: process.env.GMAIL_CLIENT_ID,
    clientSecret: process.env.GMAIL_CLIENT_SECRET,
    refreshToken: process.env.GMAIL_REFRESH_TOKEN,
    fromName: process.env.EMAIL_FROM_NAME || 'Le Monet Hotel',
  }
}

export function isEmailConfigured() {
  const c = config()
  return Boolean(c.user && c.clientId && c.clientSecret && c.refreshToken)
}

let cachedToken = null // { value, expiresAt }

async function getAccessToken({ forceRefresh = false } = {}) {
  if (!forceRefresh && cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value
  }
  const c = config()
  let res
  try {
    res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: c.clientId,
        client_secret: c.clientSecret,
        refresh_token: c.refreshToken,
        grant_type: 'refresh_token',
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    throw new EmailError('Could not reach Google to sign in to Gmail.', err.message)
  }

  const body = await res.json().catch(() => ({}))
  if (!res.ok || !body.access_token) {
    cachedToken = null
    if (body.error === 'invalid_grant') {
      throw new EmailError(
        'The Gmail sign-in has expired or was revoked. Create a new refresh token and update it on Render.',
        'invalid_grant'
      )
    }
    if (body.error === 'invalid_client') {
      throw new EmailError(
        'Google rejected the Gmail client ID or secret. Check them on Render.',
        'invalid_client'
      )
    }
    throw new EmailError(
      'Google would not sign in to Gmail. Check the Gmail settings on Render.',
      `${res.status} ${body.error || ''}`
    )
  }

  cachedToken = {
    value: body.access_token,
    expiresAt: Date.now() + (Number(body.expires_in) || 3600) * 1000,
  }
  return cachedToken.value
}

async function postMessage(raw, accessToken) {
  return fetch(SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}

export async function sendMail({ to, subject, text, html }) {
  const c = config()
  const message = buildMimeMessage({
    fromName: c.fromName,
    fromAddress: c.user,
    to,
    subject,
    text,
    html,
  })
  const raw = base64Url(message)

  let res
  try {
    res = await postMessage(raw, await getAccessToken())
    if (res.status === 401) {
      // Cached token went stale: get a fresh one and try once more.
      res = await postMessage(raw, await getAccessToken({ forceRefresh: true }))
    }
  } catch (err) {
    if (err instanceof EmailError) throw err
    throw new EmailError('Could not reach Gmail to send the email.', err.message)
  }

  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const apiMessage = body?.error?.message || ''
    if (res.status === 403 && /not been used|disabled/i.test(apiMessage)) {
      throw new EmailError(
        'The Gmail API is not turned on for this Google project. Enable it in Google Cloud.',
        apiMessage
      )
    }
    if (res.status === 403 || res.status === 401) {
      throw new EmailError(
        'Gmail refused to send. The saved sign-in may be missing permission to send email.',
        `${res.status} ${apiMessage}`
      )
    }
    if (res.status === 429) {
      throw new EmailError('Gmail is limiting sends right now. Try again later.', apiMessage)
    }
    throw new EmailError('Gmail could not send the email.', `${res.status} ${apiMessage}`)
  }
  return { messageId: body.id }
}
