# PROJECT_STATE

_Last updated: Milestone 0_

## Project
Le Monet Hotel – Holiday Buffet 2026 Early Booking Form
Reservation form + Express API + PostgreSQL. JWT-protected admin dashboard (read-only + CSV export).

## Stack (locked)
- Frontend: Vite + React (JS) + Tailwind CSS v4 (`@tailwindcss/vite`)
- Backend: Node.js + Express (ESM)
- DB: PostgreSQL via `pg`, plain SQL migrations
- Auth: JWT + bcrypt
- Deploy: Vercel (client), Render (server + Postgres, free tier)

## Conventions
- API errors: `{ success: false, message }` — success: `{ success: true, data }`
- Env values via `.env`, names only in `.env.example`
- Files: PascalCase.jsx components, camelCase others, snake_case DB

## Decisions
- Buffet dates: full "December to Remember" schedule, 2026-12-18 to 2027-01-02 (16 dates; v1 seed had 12-24, 12-25, 12-30, 12-31; rest added in migration 007)
- Pricing: per date. buffet_dates.adult_price (₱1,200 to ₱2,999 per the schedule poster); kids pay 50% of it (KID_RATE in server/src/utils/pricing.js). Backend authoritative; reservations.total_amount is NUMERIC(10,2) (migration 008)
- Guest emails: setting a reservation to Confirmed emails the guest through a Google Apps Script relay on the hotel Gmail (HTTPS POST from the server; not SMTP, which Render free blocks, and not the Gmail API, whose OAuth app needs a domain-backed home page/privacy/terms to publish). Admin chooses at confirm time to email or not; reservations.confirmation_sent_at marks sent (migration 009); setup in docs/confirmation-email-setup.md
- Admin: single seeded user, no refresh token in v1
- Admin scope: read-only table + CSV export (no status/edit/delete)
- No capacity or per-email limits
- Phone: PH mobile regex `^(\+63|0)9\d{9}$`
- Adults ≥ 1, kids ≥ 0, no max
- Success UX: inline confirmation replaces form
- Timestamps: `timestamptz` in DB, PH time (`Asia/Manila`) in admin UI
- Deps approved: `react-router-dom` (M5), plain Render build (no Docker)

## Milestones
- [x] 0 Bootstrap (this milestone)
- [ ] 1 DB migrations
- [ ] 2 Reservation create API
- [ ] 3 Auth + admin API (list, CSV)
- [ ] 4 Frontend reservation form
- [ ] 5 Frontend admin UI
- [ ] 6 Deploy

## Next step
Milestone 1 — schema and seed migrations.