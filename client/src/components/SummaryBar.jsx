import { formatPeso } from '../utils/formatCurrency.js'

// Four equal figures in one box. Cancelled bookings don't count toward
// guests or revenue.
export default function SummaryBar({ reservations }) {
  let pending = 0
  let confirmed = 0
  let guests = 0
  let revenue = 0

  for (const r of reservations) {
    if (r.status === 'pending') pending += 1
    if (r.status === 'confirmed') confirmed += 1
    if (r.status !== 'cancelled') {
      guests += (Number(r.adults) || 0) + (Number(r.kids) || 0)
      revenue += Number(r.total_amount) || 0
    }
  }

  const stats = [
    { label: 'Pending', value: pending },
    { label: 'Confirmed', value: confirmed },
    { label: 'Guests', value: guests },
    { label: 'Expected revenue', value: formatPeso(revenue) },
  ]

  return (
    <dl
      aria-label="Reservation summary"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4"
    >
      {stats.map((s) => (
        <div key={s.label} className="bg-white px-4 py-3">
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd className="mt-0.5 text-2xl font-semibold text-ink tabular-nums">
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
