// Kids pay half of the adult price for the chosen buffet date.
// The adult price itself is stored per date in buffet_dates.adult_price.
export const KID_RATE = 0.5

// Work in centavos so totals never pick up floating-point noise.
function toCents(pesos) {
  return Math.round(Number(pesos) * 100)
}

export function kidPriceFor(adultPrice) {
  return Math.round(toCents(adultPrice) * KID_RATE) / 100
}

export function computeTotal(adultPrice, { adults, kids }) {
  const adultCents = toCents(adultPrice)
  const kidCents = Math.round(adultCents * KID_RATE)
  return (adults * adultCents + kids * kidCents) / 100
}
