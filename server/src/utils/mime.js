import crypto from 'node:crypto'

// Pure helpers for building a MIME email, so they can be tested without a network.

function assertSingleLine(value, label) {
  if (/[\r\n]/.test(value)) {
    throw new Error(`${label} must not contain line breaks.`)
  }
  return value
}

// RFC 2047 encoded-word so non-ASCII (e.g. the peso sign) survives in headers.
function encodeHeader(value) {
  assertSingleLine(value, 'Header')
  // eslint-disable-next-line no-control-regex
  if (/^[\x20-\x7e]*$/.test(value)) return value
  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`
}

function quoteName(name) {
  assertSingleLine(name, 'Sender name')
  return `"${name.replace(/(["\\])/g, '\\$1')}"`
}

function base64Lines(text) {
  return (
    Buffer.from(text, 'utf8')
      .toString('base64')
      .match(/.{1,76}/g) || []
  ).join('\r\n')
}

export function base64Url(input) {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

// Returns the full RFC 2822 message (text + HTML alternatives).
export function buildMimeMessage({ fromName, fromAddress, to, subject, text, html }) {
  assertSingleLine(fromAddress, 'Sender address')
  assertSingleLine(to, 'Recipient address')
  const boundary = `lm_${crypto.randomBytes(12).toString('hex')}`

  const head = [
    `From: ${quoteName(fromName)} <${fromAddress}>`,
    `To: <${to}>`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].join('\r\n')

  const part = (type, body) =>
    [
      `--${boundary}`,
      `Content-Type: ${type}; charset="UTF-8"`,
      'Content-Transfer-Encoding: base64',
      '',
      base64Lines(body),
    ].join('\r\n')

  return `${head}\r\n\r\n${part('text/plain', text)}\r\n${part('text/html', html)}\r\n--${boundary}--\r\n`
}
