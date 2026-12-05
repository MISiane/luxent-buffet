import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ReservationTable from '../components/ReservationTable.jsx'
import StatusFilter from '../components/StatusFilter.jsx'
import SummaryBar from '../components/SummaryBar.jsx'
import {
  fetchReservations,
  downloadReservationsCsv,
  updateReservationStatus,
} from '../services/admin.js'
import { useAuth } from '../hooks/useAuth.js'
import { formatBuffetDate } from '../utils/formatDate.js'

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-paper'

const secondaryButton = `whitespace-nowrap rounded-md border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink hover:bg-paper disabled:opacity-50 ${focusRing}`

export default function AdminDashboardPage() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [filter, setFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [query, setQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [pendingIds, setPendingIds] = useState(new Set())
  const { logout } = useAuth()
  const navigate = useNavigate()

  // Load everything once; tabs, counts, date and search all work on this list.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchReservations()
      .then((data) => {
        if (!cancelled) setReservations(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    const handler = () => navigate('/admin/login', { replace: true })
    window.addEventListener('auth:logout', handler)
    return () => window.removeEventListener('auth:logout', handler)
  }, [navigate])

  // Only dates that have bookings, earliest first.
  const dateOptions = useMemo(
    () => [...new Set(reservations.map((r) => r.buffet_date))].sort(),
    [reservations]
  )

  // Date and search narrow everything; the summary and tab counts follow them.
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reservations.filter((r) => {
      if (dateFilter && r.buffet_date !== dateFilter) return false
      if (!q) return true
      return [r.full_name, r.email, r.contact_number, String(r.id)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [reservations, dateFilter, query])

  const counts = useMemo(() => {
    const c = { all: scoped.length }
    for (const r of scoped) c[r.status] = (c[r.status] || 0) + 1
    return c
  }, [scoped])

  const visible = useMemo(
    () => (filter ? scoped.filter((r) => r.status === filter) : scoped),
    [scoped, filter]
  )

  async function handleExport() {
    setExporting(true)
    setError(null)
    try {
      await downloadReservationsCsv({
        status: filter || undefined,
        date: dateFilter || undefined,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setExporting(false)
    }
  }

  async function handleStatusChange(id, status) {
    const previous = reservations.find((r) => r.id === id)
    if (!previous || previous.status === status) return

    setPendingIds((s) => new Set(s).add(id))
    setError(null)

    // Optimistic update
    setReservations((rows) =>
      rows.map((r) => (r.id === id ? { ...r, status } : r))
    )

    try {
      const updated = await updateReservationStatus(id, status)
      setReservations((rows) =>
        rows.map((r) => (r.id === id ? updated : r))
      )
    } catch (err) {
      // Rollback
      setReservations((rows) =>
        rows.map((r) => (r.id === id ? previous : r))
      )
      setError(err.message || 'Failed to update status')
    } finally {
      setPendingIds((s) => {
        const next = new Set(s)
        next.delete(id)
        return next
      })
    }
  }

  function handleLogout() {
    logout()
    navigate('/admin/login', { replace: true })
  }

  function clearFilters() {
    setFilter('')
    setDateFilter('')
    setQuery('')
  }

  const isFiltered = filter !== '' || dateFilter !== '' || query.trim() !== ''
  const exportScope = [
    dateFilter ? formatBuffetDate(dateFilter) : null,
    filter || null,
  ].filter(Boolean)

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="whitespace-nowrap text-sm font-semibold">
            Le Monet Hotel{' '}
            <span className="hidden font-normal text-muted sm:inline">
              / Buffet reservations
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || loading}
              title={
                exportScope.length
                  ? `Exports: ${exportScope.join(', ')} (search is not applied)`
                  : 'Exports all reservations'
              }
              className={secondaryButton}
            >
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
            <button type="button" onClick={handleLogout} className={secondaryButton}>
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Reservations</h1>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            disabled={loading}
            className={secondaryButton}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        <SummaryBar reservations={scoped} />

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <circle cx="9" cy="9" r="5.5" />
              <path d="m13.5 13.5 3.5 3.5" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search reservations"
              placeholder="Search name, email or number"
              className="w-full rounded-md border border-line bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by buffet date"
            className="rounded-md border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <option value="">All dates</option>
            {dateOptions.map((d) => (
              <option key={d} value={d}>
                {formatBuffetDate(d)}
              </option>
            ))}
          </select>
          <p className="text-sm text-muted sm:ml-auto">
            Showing {visible.length} of {reservations.length}
          </p>
        </div>

        <div>
          <StatusFilter value={filter} onChange={setFilter} counts={counts} />

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="mt-4">
            {loading && reservations.length === 0 ? (
              <div className="rounded-lg border border-line bg-white p-10 text-center text-sm text-muted">
                Loading reservations…
              </div>
            ) : (
              <ReservationTable
                reservations={visible}
                onStatusChange={handleStatusChange}
                pendingIds={pendingIds}
                isFiltered={isFiltered}
                onClearFilters={clearFilters}
              />
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
