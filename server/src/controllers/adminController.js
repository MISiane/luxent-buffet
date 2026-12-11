import {
  listReservations,
  exportReservations,
  updateReservationStatus,
  findReservation,
  ALLOWED_STATUSES,
} from '../services/adminService.js'
import { deliverConfirmation } from '../services/confirmationService.js'
import { toCsv } from '../utils/csv.js'

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

// Reads ?status= and ?date= and returns { filters } or { error } for a 400.
function parseFilters(query) {
  const { status, date } = query
  if (status && !ALLOWED_STATUSES.includes(status)) {
    return { error: 'Invalid status filter.' }
  }
  if (date && !DATE_REGEX.test(date)) {
    return { error: 'Invalid date filter.' }
  }
  return { filters: { status: status || undefined, date: date || undefined } }
}

export async function getReservations(req, res, next) {
  try {
    const { filters, error } = parseFilters(req.query)
    if (error) {
      return res.status(400).json({ success: false, message: error })
    }
    const data = await listReservations(filters)
    return res.json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

export async function exportReservationsCsv(req, res, next) {
  try {
    const { filters, error } = parseFilters(req.query)
    if (error) {
      return res.status(400).json({ success: false, message: error })
    }
    const rows = await exportReservations(filters)

    const headers = [
      'id',
      'full_name',
      'contact_number',
      'email',
      'buffet_date',
      'adults',
      'kids',
      'total_amount',
      'status',
      'status_updated_at_manila',
      'created_at_manila',
    ]

    const lines = rows.map((r) => [
      r.id,
      r.full_name,
      r.contact_number,
      r.email,
      r.buffet_date,
      r.adults,
      r.kids,
      r.total_amount,
      r.status,
      r.status_updated_at_manila,
      r.created_at_manila,
    ])

    const csv = toCsv(headers, lines)
    const stamp = new Date().toISOString().slice(0, 10)
    const suffix =
      (filters.date ? `_${filters.date}` : '') +
      (filters.status ? `_${filters.status}` : '')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="reservations${suffix}_${stamp}.csv"`
    )
    return res.send(csv)
  } catch (err) {
    next(err)
  }
}

export async function patchReservationStatus(req, res, next) {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid reservation id.',
      })
    }

    const { status } = req.body || {}
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status.',
        field: 'status',
      })
    }

    const outcome = await updateReservationStatus(id, status)
    if (!outcome) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found.',
      })
    }

    let { reservation } = outcome
    let email = null

    // Email only when it newly becomes confirmed, has never been emailed, and the
    // admin did not choose "confirm without email" (notify: false).
    const notify = (req.body || {}).notify !== false
    if (
      notify &&
      status === 'confirmed' &&
      outcome.previousStatus !== 'confirmed' &&
      !reservation.confirmation_sent_at
    ) {
      email = await deliverConfirmation(id)
      if (email.reservation) reservation = email.reservation
    }

    return res.json({
      success: true,
      data: reservation,
      email: email && { result: email.result, message: email.message },
    })
  } catch (err) {
    next(err)
  }
}

// Lets the admin retry (or send late) the confirmation email for a confirmed booking.
export async function sendConfirmationEmail(req, res, next) {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid reservation id.',
      })
    }

    const reservation = await findReservation(id)
    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found.',
      })
    }
    if (reservation.status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Only confirmed reservations can be emailed.',
      })
    }

    const email = await deliverConfirmation(id)
    return res.json({
      success: true,
      data: email.reservation || reservation,
      email: { result: email.result, message: email.message },
    })
  } catch (err) {
    next(err)
  }
}