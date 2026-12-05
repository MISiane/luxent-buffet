import { pool } from '../config/db.js'
import { toManilaString } from '../utils/datetime.js'

const SELECT_COLUMNS = `
  id, full_name, contact_number, email, buffet_date,
  adults, kids, total_amount, status, status_updated_at, created_at
`

export const ALLOWED_STATUSES = ['pending', 'contacted', 'confirmed', 'cancelled']

function decorate(row) {
  return {
    ...row,
    created_at_manila: toManilaString(row.created_at),
    status_updated_at_manila: row.status_updated_at
      ? toManilaString(row.status_updated_at)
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

export async function updateReservationStatus(id, status) {
  const { rows } = await pool.query(
    `UPDATE reservations
        SET status = $1,
            status_updated_at = NOW()
      WHERE id = $2
      RETURNING ${SELECT_COLUMNS}`,
    [status, id]
  )
  if (rows.length === 0) return null
  return decorate(rows[0])
}