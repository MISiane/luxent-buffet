const FORMATTER = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPeso(amount) {
  return FORMATTER.format(amount)
}

// "₱1,200" — whole pesos without trailing zeros, for compact labels.
const COMPACT_FORMATTER = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatPesoCompact(amount) {
  return COMPACT_FORMATTER.format(amount)
}