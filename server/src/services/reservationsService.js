import { pool } from '../config/db.js'
import { computeTotal, kidPriceFor } from '../utils/pricing.js'

// Returns { adult_price } for an active date, or null if it is not bookable.
export async function findActiveBuffetDate(dateStr) {
  const { rows } = await pool.query(
    'SELECT adult_price FROM buffet_dates WHERE date = $1 AND is_active = TRUE',
    [dateStr]
  )
  if (rows.length === 0) return null
  return { adult_price: Number(rows[0].adult_price) }
}

export async function listActiveBuffetDates() {
  const { rows } = await pool.query(
    `SELECT date, label, menu, adult_price
       FROM buffet_dates
      WHERE is_active = TRUE
      ORDER BY date ASC`
  )
  return rows.map((r) => {
    const adult_price = Number(r.adult_price)
    return {
      date: r.date,
      label: r.label,
      menu: r.menu,
      adult_price,
      kid_price: kidPriceFor(adult_price),
    }
  })
}

export async function createReservation(input, adultPrice) {
  const total_amount = computeTotal(adultPrice, input)
  const { rows } = await pool.query(
    `INSERT INTO reservations
       (full_name, contact_number, email, buffet_date, adults, kids, total_amount)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, full_name, contact_number, email, buffet_date,
               adults, kids, total_amount, created_at`,
    [
      input.full_name,
      input.contact_number,
      input.email,
      input.buffet_date,
      input.adults,
      input.kids,
      total_amount,
    ]
  )
  return rows[0]
}