/**
 * Le Monet Hotel: mail relay for guest confirmation emails.
 *
 * Paste this into a new project at https://script.google.com while signed in as the
 * Gmail account that should send the emails. Setup steps: docs/confirmation-email-setup.md
 *
 * The server posts { secret, to, subject, text, html, fromName } and this script sends the
 * email from your Gmail. Free Gmail accounts can send about 100 emails a day this way.
 */

// 1. Replace this with a long random string (for example 40 letters and numbers).
// 2. Put the same string in MAIL_RELAY_SECRET on Render.
// Keep it private: anyone with this secret and the web app address can send email as you.
const SECRET = 'CHANGE-ME-to-a-long-random-string';

const EMAIL_PATTERN = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

function doPost(e) {
  try {
    if (!SECRET || SECRET.indexOf('CHANGE-ME') === 0) {
      return reply({ ok: false, error: 'not_set_up' });
    }

    const data = JSON.parse(e.postData.contents);

    if (data.secret !== SECRET) {
      return reply({ ok: false, error: 'unauthorized' });
    }
    if (!EMAIL_PATTERN.test(data.to || '')) {
      return reply({ ok: false, error: 'bad_recipient' });
    }
    if (!data.subject || !data.text || !data.html) {
      return reply({ ok: false, error: 'bad_request' });
    }
    if (MailApp.getRemainingDailyQuota() < 1) {
      return reply({ ok: false, error: 'quota' });
    }

    MailApp.sendEmail(data.to, data.subject, data.text, {
      htmlBody: data.html,
      name: data.fromName || 'Le Monet Hotel',
    });
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: 'script_error', detail: String(err) });
  }
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// Run this once from the editor (select "authorize" and click Run) to grant permission
// to send email. It sends nothing.
function authorize() {
  Logger.log('Emails you can still send today: ' + MailApp.getRemainingDailyQuota());
}
