import { formatPeso } from '../utils/formatCurrency.js'

export default function LiveTotal({ adults, kids, adultPrice, kidPrice, total }) {
  // Prices differ per buffet date, so nothing to show until one is chosen.
  if (adultPrice === null) {
    return (
      <div className="rounded-md bg-gray-50 border border-gray-200 p-4 text-sm text-gray-600">
        Select a date to see the price and your total.
      </div>
    )
  }

  return (
    <div className="rounded-md bg-gray-50 border border-gray-200 p-4">
      <div className="flex items-center justify-between text-sm text-black">
        <span>
          Adults × {adults}{' '}
          <span className="text-gray-500">({formatPeso(adultPrice)} each)</span>
        </span>
        <span>{formatPeso(Number(adults) * adultPrice)}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-sm text-black">
        <span>
          Kids × {kids}{' '}
          <span className="text-gray-500">
            ({formatPeso(kidPrice)} each, half price)
          </span>
        </span>
        <span>{formatPeso(Number(kids) * kidPrice)}</span>
      </div>
      <div className="mt-3 pt-3 border-t border-gray-200 flex items-center justify-between">
        <span className="text-sm font-medium text-black">Estimated Total</span>
        <span className="text-lg font-semibold text-black">{formatPeso(total)}</span>
      </div>
    </div>
  )
}
