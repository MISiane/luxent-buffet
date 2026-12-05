import { STATUS_OPTIONS } from './StatusSelect.jsx'

const TABS = [{ value: '', label: 'All' }, ...STATUS_OPTIONS]

export default function StatusFilter({ value, onChange, counts }) {
  return (
    <div
      role="group"
      aria-label="Filter by status"
      className="flex gap-1 overflow-x-auto border-b border-line"
    >
      {TABS.map((tab) => {
        const active = value === tab.value
        const count = tab.value === '' ? counts.all : counts[tab.value] ?? 0
        return (
          <button
            key={tab.value || 'all'}
            type="button"
            onClick={() => onChange(tab.value)}
            aria-pressed={active}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium
              focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand
              ${
                active
                  ? 'border-brand text-brand'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
          >
            {tab.label}
            <span className="ml-1.5 tabular-nums text-muted">{count}</span>
          </button>
        )
      })}
    </div>
  )
}
