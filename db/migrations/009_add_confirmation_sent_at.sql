-- When the guest was emailed their confirmation. NULL means "not emailed yet".
-- Safe to run more than once.
ALTER TABLE reservations
  ADD COLUMN IF NOT EXISTS confirmation_sent_at TIMESTAMPTZ;
