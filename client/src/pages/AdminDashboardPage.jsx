import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ReservationTable from '../components/ReservationTable.jsx'
import StatusFilter from '../components/StatusFilter.jsx'
import SummaryBar from '../components/SummaryBar.jsx'
import ConfirmEmailDialog from '../components/ConfirmEmailDialog.jsx'
import {
  fetchReservations,
  downloadReservationsCsv,
  updateReservationStatus,
  sendConfirmationEmail,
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
  const [emailingIds, setEmailingIds] = useState(new Set())
  const [confirming, setConfirming] = useState(null) // reservation waiting for a choice
  const [notice, setNotice] = useState(null) // { kind: 'success' | 'warning', text }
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

  // Turns the server's email outcome into a message for the admin.
  // statusSaved is false when the admin only retried the email (no status change).
  function showEmailNotice(email, { statusSaved = true } = {}) {
    const prefix = statusSaved ? 'Status saved. ' : ''
    if (!email) {
      setNotice(null)
    } else if (email.result === 'sent') {
      setNotice({ kind: 'success', text: email.message })
    } else if (email.result === 'not_configured') {
      setNotice({ kind: 'warning', text: `${prefix}${email.message}` })
    } else {
      setNotice({
        kind: 'warning',
        text: `${statusSaved ? 'Status saved, but the' : 'The'} email was not sent. ${email.message} Use "Send email" on the reservation to try again.`,
      })
    }
  }

  function replaceReservation(updated) {
    setReservations((rows) => rows.map((r) => (r.id === updated.id ? updated : r)))
  }

  // Confirming a never-emailed reservation asks first; everything else applies at once.
  function requestStatusChange(id, status) {
    const row = reservations.find((r) => r.id === id)
    if (!row || row.status === status) return
    if (status === 'confirmed' && !row.confirmation_sent_at) {
      setConfirming(row)
      return
    }
    applyStatusChange(id, status)
  }

  async function applyStatusChange(id, status, { notify = true } = {}) {
    const previous = reservations.find((r) => r.id === id)
    if (!previous || previous.status === status) return

    setPendingIds((s) => new Set(s).add(id))
    setError(null)
    setNotice(null)

    // Optimistic update
    setReservations((rows) =>
      rows.map((r) => (r.id === id ? { ...r, status } : r))
    )

    try {
      const { reservation, email } = await updateReservationStatus(id, status, {
        notify,
      })
      replaceReservation(reservation)
      showEmailNotice(email)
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

  function handleDialogChoice(notify) {
    const row = confirming
    setConfirming(null)
    applyStatusChange(row.id, 'confirmed', { notify })
  }

  async function handleSendEmail(id) {
    setEmailingIds((s) => new Set(s).add(id))
    setError(null)
    setNotice(null)
    try {
      const { reservation, email } = await sendConfirmationEmail(id)
      replaceReservation(reservation)
      showEmailNotice(email, { statusSaved: false })
    } catch (err) {
      setError(err.message || 'Failed to send email')
    } finally {
      setEmailingIds((s) => {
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

          {notice && (
            <div
              role="status"
              className={`mt-4 flex items-start justify-between gap-3 rounded-md border p-3 text-sm ${
                notice.kind === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="shrink-0 font-medium underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Dismiss
              </button>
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
                onStatusChange={requestStatusChange}
                onSendEmail={handleSendEmail}
                pendingIds={pendingIds}
                emailingIds={emailingIds}
                isFiltered={isFiltered}
                onClearFilters={clearFilters}
              />
            )}
          </div>
        </div>
      </div>

      {confirming && (
        <ConfirmEmailDialog
          reservation={confirming}
          onChoose={handleDialogChoice}
          onCancel={() => setConfirming(null)}
        />
      )}
    </main>
  )
}
