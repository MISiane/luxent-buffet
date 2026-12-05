import { useCallback, useEffect, useRef, useState } from 'react'
import diningRoom from '../assets/buffet/dining-room.webp'
import desserts from '../assets/buffet/desserts.webp'
import coldCuts from '../assets/buffet/cold-cuts.webp'
import liveBand from '../assets/buffet/live-band.webp'
import schedule from '../assets/buffet/schedule.webp'

// `wide` slides (the schedule poster) are shown whole instead of cropped, and
// open in a pannable viewer because the small print is unreadable at card size.
const SLIDES = [
  {
    src: diningRoom,
    caption: 'Dining area',
    alt: 'Festive dining area with a decorated Christmas tree and set tables',
  },
  {
    src: desserts,
    caption: 'Bread and dessert station',
    alt: 'Dessert station with breads, pastries, pandan cheesecake bites and Christmas cupcakes',
  },
  {
    src: coldCuts,
    caption: 'Cold cuts and cakes',
    alt: 'Cold cuts, cheese and fruit platters beside a New Year cake',
  },
  {
    src: liveBand,
    caption: 'Live bands',
    alt: 'Live band performing on a decorated stage during an evening buffet',
  },
  {
    src: schedule,
    caption: 'Full schedule and prices',
    alt: 'December to Remember dinner buffet schedule with dates, cuisines and prices from December 18 to January 2',
    wide: true,
  },
]

const COUNT = SLIDES.length

const iconButton =
  'inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-700 hover:bg-gray-100 ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-30 disabled:hover:bg-transparent'

function Chevron({ direction }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === 'left' ? 'm12 4-6 6 6 6' : 'm8 4 6 6-6 6'} />
    </svg>
  )
}

function Lightbox({ index, onClose, onChange }) {
  const slide = SLIDES[index]
  const closeRef = useRef(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' && index < COUNT - 1) onChange(index + 1)
      else if (e.key === 'ArrowLeft' && index > 0) onChange(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, onClose, onChange])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buffet photo viewer"
      className="fixed inset-0 z-50 flex flex-col bg-black/90"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="min-w-0 truncate text-sm">
          {slide.caption}
          <span className="ml-2 text-white/60 tabular-nums">
            {index + 1} / {COUNT}
          </span>
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Close
        </button>
      </div>

      {/* m-auto centers the image when it fits and lets it scroll from the
          left edge when it is wider than the screen (the schedule on phones). */}
      <div className="flex min-h-0 flex-1 overflow-auto px-4">
        <img
          src={slide.src}
          alt={slide.alt}
          onClick={(e) => e.stopPropagation()}
          className={
            slide.wide
              ? 'm-auto h-auto min-w-[880px] max-w-none rounded-md sm:min-w-0 sm:max-w-full'
              : 'm-auto max-h-full max-w-full rounded-md object-contain'
          }
        />
      </div>

      <div
        className="flex items-center justify-center gap-2 px-4 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onChange(index - 1)}
          disabled={index === 0}
          className="rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onChange(index + 1)}
          disabled={index === COUNT - 1}
          className="rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30"
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default function BuffetCarousel() {
  const trackRef = useRef(null)
  const frame = useRef(0)
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(null)

  const handleScroll = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const el = trackRef.current
      if (!el || !el.clientWidth) return
      const next = Math.round(el.scrollLeft / el.clientWidth)
      setActive(Math.max(0, Math.min(COUNT - 1, next)))
    })
  }, [])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function goTo(i) {
    const el = trackRef.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Buffet photos and schedule"
      className="-mx-6 -mt-6 mb-6 overflow-hidden rounded-t-lg sm:-mx-8 sm:-mt-8"
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        tabIndex={0}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-700"
      >
        {SLIDES.map((slide, i) => (
          <div
            key={slide.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${COUNT}`}
            className="w-full shrink-0 snap-center"
          >
            <button
              type="button"
              onClick={() => setOpen(i)}
              className={`relative block aspect-[4/3] w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-700 ${
                slide.wide ? 'bg-stone-200' : 'bg-stone-100'
              }`}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                loading={i === 0 ? 'eager' : 'lazy'}
                draggable="false"
                className={`h-full w-full ${
                  slide.wide ? 'object-contain' : 'object-cover'
                }`}
              />
              <span className="sr-only">Opens a larger view</span>
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-2 sm:px-8">
        <p className="min-w-0 truncate text-sm text-gray-700" aria-live="polite">
          {SLIDES[active].caption}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            disabled={active === 0}
            aria-label="Previous photo"
            className={iconButton}
          >
            <Chevron direction="left" />
          </button>
          <span className="w-10 text-center text-xs text-gray-500 tabular-nums">
            {active + 1} / {COUNT}
          </span>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            disabled={active === COUNT - 1}
            aria-label="Next photo"
            className={iconButton}
          >
            <Chevron direction="right" />
          </button>
        </div>
      </div>

      {open !== null && (
        <Lightbox
          index={open}
          onClose={() => setOpen(null)}
          onChange={setOpen}
        />
      )}
    </section>
  )
}
