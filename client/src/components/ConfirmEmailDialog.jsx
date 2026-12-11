import { useEffect, useRef } from 'react'
import { formatBuffetDate } from '../utils/formatDate.js'

const buttonBase =
  'rounded-md px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

// Asks what to do when a reservation is about to become Confirmed.
export default function ConfirmEmailDialog({ reservation, onChoose, onCancel }) {
  const panelRef = useRef(null)
  const firstRef = useRef(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    firstRef.current?.focus()
    return () => previouslyFocused?.focus?.()
  }, [])

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      onCancel()
      return
    }
    if (e.key !== 'Tab') return
    // Keep Tab inside the dialog.
    const items = panelRef.current.querySelectorAll('button')
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onCancel}
      onKeyDown={onKeyDown}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-email-title"
        className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-email-title" className="text-lg font-semibold text-ink">
          Confirm this reservation?
        </h2>
        <p className="mt-2 text-sm text-ink">
          <span className="font-medium">{reservation.full_name}</span>,{' '}
          {formatBuffetDate(reservation.buffet_date)}
        </p>
        <p className="mt-1 text-sm text-muted">
          Send a confirmation email to{' '}
          <span className="break-all text-ink">{reservation.email}</span>?
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className={`${buttonBase} border border-line bg-white text-ink hover:bg-paper`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onChoose(false)}
            className={`${buttonBase} border border-line bg-white text-ink hover:bg-paper`}
          >
            Confirm without email
          </button>
          <button
            ref={firstRef}
            type="button"
            onClick={() => onChoose(true)}
            className={`${buttonBase} bg-brand text-white hover:bg-brand-dark`}
          >
            Confirm and email guest
          </button>
        </div>
      </div>
    </div>
  )
}
