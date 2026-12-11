import { pool } from '../config/db.js'
import { toManilaString } from '../utils/datetime.js'

const COLUMNS = [
  'id', 'full_name', 'contact_number', 'email', 'buffet_date',
  'adults', 'kids', 'total_amount', 'status', 'status_updated_at',
  'confirmation_sent_at', 'created_at',
]
const SELECT_COLUMNS = COLUMNS.join(', ')
const prefixed = (alias) => COLUMNS.map((c) => `${alias}.${c}`).join(', ')

export const ALLOWED_STATUSES = ['pending', 'contacted', 'confirmed', 'cancelled']

function decorate(row) {
  return {
    ...row,
    created_at_manila: toManilaString(row.created_at),
    status_updated_at_manila: row.status_updated_at
      ? toManilaString(row.status_updated_at)
      : null,
    confirmation_sent_at_manila: row.confirmation_sent_at
      ? toManilaString(row.confirmation_sent_at)
      : null,
  }
}

// Optional filters: status ('pending'...) and buffet date ('YYYY-MM-DD').
async function queryReservations({ status, date } = {}) {
  const params = []
  const clauses = []
  if (status) {
    params.push(status)
    clauses.push(`status = $${params.length}`)
  }
  if (date) {
    params.push(date)
    clauses.push(`buffet_date = $${params.length}`)
  }
  const where = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : ''
  const { rows } = await pool.query(
    `SELECT ${SELECT_COLUMNS}
       FROM reservations${where}
      ORDER BY created_at DESC`,
    params
  )
  return rows.map(decorate)
}

export function listReservations(filters) {
  return queryReservations(filters)
}

export function exportReservations(filters) {
  return queryReservations(filters)
}

export async function findReservation(id) {
  const { rows } = await pool.query(
    `SELECT ${SELECT_COLUMNS} FROM reservations WHERE id = $1`,
    [id]
  )
  return rows.length ? decorate(rows[0]) : null
}

// Returns { reservation, previousStatus }, or null if the id does not exist.
// The previous status lets the caller tell "just became confirmed" from "already was".
export async function updateReservationStatus(id, status) {
  const { rows } = await pool.query(
    `WITH prev AS (
       SELECT status FROM reservations WHERE id = $2 FOR UPDATE
     )
     UPDATE reservations r
        SET status = $1,
            status_updated_at = NOW()
       FROM prev
      WHERE r.id = $2
      RETURNING ${prefixed('r')}, prev.status AS previous_status`,
    [status, id]
  )
  if (rows.length === 0) return null
  const { previous_status: previousStatus, ...row } = rows[0]
  return { reservation: decorate(row), previousStatus }
}

// Everything the confirmation email needs, including the day's menu.
export async function getReservationForEmail(id) {
  const { rows } = await pool.query(
    `SELECT ${prefixed('r')}, b.menu
       FROM reservations r
       LEFT JOIN buffet_dates b ON b.date = r.buffet_date
      WHERE r.id = $1`,
    [id]
  )
  return rows.length ? rows[0] : null
}

export async function markConfirmationSent(id) {
  const { rows } = await pool.query(
    `UPDATE reservations
        SET confirmation_sent_at = NOW()
      WHERE id = $1
      RETURNING ${SELECT_COLUMNS}`,
    [id]
  )
  return rows.length ? decorate(rows[0]) : null
}
