// The guest-facing confirmation email. Edit the wording here.
// Everything that comes from the guest (name, etc.) is HTML-escaped.

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const PESO = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// "2026-12-24" -> "Thursday, December 24, 2026" (plain calendar date, no time zone shifts)
export function formatLongDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''))
  if (!m) return String(value || '')
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${Number(m[3])}, ${m[1]}`
}

export function formatGuests(adults, kids) {
  const a = Number(adults) || 0
  const k = Number(kids) || 0
  const parts = [`${a} adult${a === 1 ? '' : 's'}`]
  if (k > 0) parts.push(`${k} kid${k === 1 ? '' : 's'}`)
  return parts.join(', ')
}

export function buildConfirmationEmail(reservation, { hotelName = 'Le Monet Hotel' } = {}) {
  const r = reservation
  const details = [
    ['Reservation number', `#${r.id}`],
    ['Date', formatLongDate(r.buffet_date)],
    ...(r.menu ? [['Menu', r.menu]] : []),
    ['Guests', formatGuests(r.adults, r.kids)],
    ['Total', PESO.format(Number(r.total_amount) || 0)],
  ]

  const subject = `Your ${hotelName} buffet reservation is confirmed (#${r.id})`

  const intro = `Your reservation for the ${hotelName} dinner buffet is confirmed. We look forward to welcoming you.`
  const keep = 'Please keep this email and give your reservation number when you arrive.'
  const help = 'Need to change or cancel? Just reply to this email and we will help.'

  const text = [
    `Dear ${r.full_name},`,
    '',
    intro,
    '',
    ...details.map(([label, value]) => `${label}: ${value}`),
    '',
    keep,
    help,
    '',
    'Warm regards,',
    hotelName,
    '',
  ].join('\n')

  const rows = details
    .map(
      ([label, value]) => `
          <tr>
            <td style="padding:10px 0;border-top:1px solid #e5e7eb;color:#6b7280;font-size:14px;width:40%;vertical-align:top;">${escapeHtml(label)}</td>
            <td style="padding:10px 0;border-top:1px solid #e5e7eb;color:#111827;font-size:14px;font-weight:600;vertical-align:top;">${escapeHtml(value)}</td>
          </tr>`
    )
    .join('')

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#7f1d1d;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.5px;">${escapeHtml(hotelName)}</td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 16px;font-size:20px;color:#111827;">Your reservation is confirmed</h1>
              <p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#111827;">Dear ${escapeHtml(r.full_name)},</p>
              <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#111827;">${escapeHtml(intro)}</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-bottom:1px solid #e5e7eb;">${rows}
              </table>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#111827;">${escapeHtml(keep)}</p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#111827;">${escapeHtml(help)}</p>
              <p style="margin:0;font-size:14px;line-height:1.5;color:#111827;">Warm regards,<br>${escapeHtml(hotelName)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { subject, text, html }
}
