# Guest confirmation emails: setup

When an admin sets a reservation to **Confirmed**, the site can email the guest. Emails are
sent from your Gmail account through a small Google Apps Script. It is free and needs no
domain, no privacy-policy page and no Google app review.

How it works: the server posts the email over HTTPS to your script, and the script sends it
from Gmail. (Render's free plan blocks normal email ports, which is why we do not use SMTP.)

Until the steps below are done, the site works normally. Confirming a reservation simply
shows "Email is not set up yet" and nothing is sent.

## 1. Update the database (once)

In the Neon SQL Editor, run:

```sql
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS confirmation_sent_at TIMESTAMPTZ;
```

## 2. Create the script

1. Sign in to the Gmail account that should send the emails.
2. Open <https://script.google.com> and choose **New project**.
3. Delete the sample code and paste in everything from `docs/apps-script/mail-relay.gs`.
4. Change `SECRET` to a long random string (40 or more letters and numbers). Keep a copy in a
   password manager. You will need it again in step 4.
5. Click **Save**.

## 3. Allow it to send, then deploy

1. In the function menu at the top, choose **authorize** and click **Run**.
2. Google asks for permission. Click **Review permissions**, choose your account, then
   **Advanced**, **Go to (project name) (unsafe)**, and **Allow**. The "unsafe" warning appears
   because it is your own unreviewed script. It only asks to send email as you.
3. Click **Deploy**, then **New deployment**, then the gear icon and **Web app**.
4. Set **Execute as** to **Me** and **Who has access** to **Anyone**.
5. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 4. Add settings on Render

In your Render service, open **Environment** and add:

| Name | Value |
| --- | --- |
| `MAIL_RELAY_URL` | the Web app URL from step 3 |
| `MAIL_RELAY_SECRET` | the same string you put in `SECRET` |
| `EMAIL_FROM_NAME` | optional, shown as the sender name (default: Le Monet Hotel) |

Save. Render redeploys on its own.

## 5. Test

1. Make a reservation on the form using an email address you can read.
2. In the admin panel, change its status to Confirmed and choose **Confirm and email guest**.
3. The row should show "Guest emailed". Check the inbox (and spam folder the first time).

## Notes

- **Daily limit.** A free Gmail account can send about 100 emails a day through a script.
  Each confirmation is one email.
- **Keep it private.** Anyone with the Web app URL and the secret can send email as you.
  Never put them in the code, in GitHub, or in chat. If they leak, change `SECRET` in the
  script, deploy a new version, and update Render.
- **Changing the script.** After any edit, choose **Deploy**, **Manage deployments**, edit the
  deployment and pick **New version**. Saving alone does not update the live web app.
- **If an email fails.** The status is still saved. The admin sees a warning and the row shows
  "Not emailed" with a **Send email** button to retry.

## Troubleshooting

| Message in the admin panel | Fix |
| --- | --- |
| unexpected reply | The deployment must be a web app open to "Anyone", and the URL on Render must end in `/exec`. |
| rejected the secret | `MAIL_RELAY_SECRET` on Render does not match `SECRET` in the script. |
| placeholder secret | Set `SECRET` in the script and deploy a new version. |
| daily email limit | The 100-a-day limit was reached. Try again tomorrow. |
| Could not reach the mail relay | Google was slow or down. Use **Send email** to retry. |
