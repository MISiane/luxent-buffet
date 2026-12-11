# Guest confirmation emails

When an admin sets a reservation to **Confirmed**, the server emails the guest a
confirmation. It sends through the **Gmail API** (HTTPS) as the hotel's Gmail account.
It does not use SMTP, because Render's free plan blocks the SMTP ports.

If the settings below are missing, the site works as before and the admin sees
"Email is not set up on the server yet".

## 1. Run the database change first

In the Neon SQL Editor (safe to run more than once):

```sql
ALTER TABLE reservations
  ADD COLUMN IF NOT EXISTS confirmation_sent_at TIMESTAMPTZ;
```

Do this **before** merging and deploying, or the admin list will fail until it is run.

## 2. Create the Gmail sign-in (one time, about 10 minutes)

Do this signed in as the Gmail account that will send the emails.

1. Go to <https://console.cloud.google.com> and create a project, e.g. "Le Monet Buffet".
2. Search for **Gmail API** and click **Enable**.
3. Open the **OAuth consent screen** (called **Google Auth Platform** in newer consoles).
   Choose **External**, set an app name and use your Gmail for the support and contact emails.
4. Under **Data access** (scopes) add `https://www.googleapis.com/auth/gmail.send`.
5. Under **Audience**, click **Publish app** so the status is **In production**.
   While an app is in *Testing*, Google can expire the sign-in after 7 days.
   You do not need Google's verification review, because only your own account uses the app.
   You will see a "Google hasn't verified this app" warning in step 8; that is expected.
6. Under **Clients** (or **Credentials**), create an **OAuth client ID** of type
   **Web application**. Add this **Authorized redirect URI**:
   `https://developers.google.com/oauthplayground`
   Copy the **Client ID** and **Client secret**.
7. Open <https://developers.google.com/oauthplayground>. Click the gear icon, tick
   **Use your own OAuth credentials**, and paste the Client ID and secret.
8. In the left box type the scope `https://www.googleapis.com/auth/gmail.send`
   and click **Authorize APIs**. Pick the Gmail account, click **Advanced**, then
   **Go to ... (unsafe)**, and allow.
9. Click **Exchange authorization code for tokens** and copy the **Refresh token**.

## 3. Add the settings on Render

Service, then **Environment**. Add these four, then save (Render redeploys):

| Name | Value |
| --- | --- |
| `GMAIL_USER` | the Gmail address that sends the emails |
| `GMAIL_CLIENT_ID` | from step 6 |
| `GMAIL_CLIENT_SECRET` | from step 6 |
| `GMAIL_REFRESH_TOKEN` | from step 9 |

Optional: `EMAIL_FROM_NAME` (default `Le Monet Hotel`).

Treat the secret and refresh token like passwords: never commit them or paste them in chat.
If one leaks, remove the app's access at <https://myaccount.google.com/permissions> and redo step 7 to 9.

## 4. Test

In the admin page, make a test reservation with your own email address and set it to
Confirmed. Choose **Confirm and email guest**. The email also appears in the Gmail
account's **Sent** folder.

## Troubleshooting

The admin page shows the reason when an email fails. The booking stays confirmed and the
row shows **Not emailed** with a **Send email** button to retry.

| Message | Fix |
| --- | --- |
| Gmail sign-in has expired or was revoked | Redo steps 7 to 9 and update `GMAIL_REFRESH_TOKEN` (if the app was left in Testing, publish it first) |
| Google rejected the Gmail client ID or secret | Re-copy `GMAIL_CLIENT_ID` and `GMAIL_CLIENT_SECRET` |
| The Gmail API is not turned on | Step 2: enable the Gmail API in the same project |
| Gmail refused to send | The sign-in lacks the send permission; redo step 8 with the scope above |
| Gmail is limiting sends | A regular Gmail account has a daily sending limit; try again later |

## Changing the wording

The email text and layout are in `server/src/utils/confirmationEmail.js`.
