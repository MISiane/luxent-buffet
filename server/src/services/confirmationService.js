import { getReservationForEmail, markConfirmationSent } from './adminService.js'
import { isEmailConfigured, sendMail } from './emailService.js'
import { buildConfirmationEmail } from '../utils/confirmationEmail.js'

// Emails the guest their confirmation. Never throws for delivery problems:
// the caller has already saved the status, and that must stay saved.
// Returns { result: 'sent' | 'failed' | 'not_configured', message, reservation? }.
export async function deliverConfirmation(id) {
  if (!isEmailConfigured()) {
    return {
      result: 'not_configured',
      message: 'Email is not set up on the server yet, so no email was sent.',
    }
  }

  const reservation = await getReservationForEmail(id)
  if (!reservation) {
    return { result: 'failed', message: 'Reservation not found.' }
  }

  try {
    await sendMail({ to: reservation.email, ...buildConfirmationEmail(reservation) })
  } catch (err) {
    // Log the technical detail for Render's logs; show the admin the friendly message.
    console.error(`Confirmation email for reservation ${id} failed:`, err.message)
    return {
      result: 'failed',
      message: err.userMessage || 'The email could not be sent.',
    }
  }

  const message = `Confirmation email sent to ${reservation.email}.`
  try {
    const updated = await markConfirmationSent(id)
    return { result: 'sent', message, reservation: updated }
  } catch (err) {
    // The email did go out; only the "emailed" marker failed to save.
    console.error(`Could not record confirmation email for reservation ${id}:`, err.message)
    return { result: 'sent', message }
  }
}
