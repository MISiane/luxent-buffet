-- Per-date pricing for the "December to Remember" dinner buffet.
-- adult_price is per adult; kids pay 50% of it (the rate lives in server/src/utils/pricing.js).
-- Safe to run more than once. Dates added later without a price get the 1200.00 default,
-- so set adult_price whenever you add a date with a different price.

ALTER TABLE buffet_dates
  ADD COLUMN IF NOT EXISTS adult_price NUMERIC(10,2) NOT NULL DEFAULT 1200.00;

ALTER TABLE buffet_dates
  ADD COLUMN IF NOT EXISTS menu TEXT;

UPDATE buffet_dates AS b
   SET adult_price = v.price,
       menu        = v.menu
  FROM (VALUES
    (DATE '2026-12-18', 1200.00, 'International'),
    (DATE '2026-12-19', 1499.00, 'Japanese'),
    (DATE '2026-12-20', 1200.00, 'Thai-Viet'),
    (DATE '2026-12-21', 1200.00, 'Asian'),
    (DATE '2026-12-22', 1200.00, 'Chinese'),
    (DATE '2026-12-23', 1200.00, 'Chinese'),
    (DATE '2026-12-24', 2599.00, 'Noche Buena: Filipino-American'),
    (DATE '2026-12-25', 1299.00, 'Paskong Pinoy'),
    (DATE '2026-12-26', 1499.00, 'Japanese'),
    (DATE '2026-12-27', 1200.00, 'Italian & Spanish'),
    (DATE '2026-12-28', 1200.00, 'International'),
    (DATE '2026-12-29', 1200.00, 'Chinese-Korean'),
    (DATE '2026-12-30', 1200.00, 'International'),
    (DATE '2026-12-31', 2999.00, 'New Year''s Eve Media Noche Feast'),
    (DATE '2027-01-01', 1200.00, 'Asian and American'),
    (DATE '2027-01-02', 1200.00, 'International')
  ) AS v(date, price, menu)
 WHERE b.date = v.date;

-- Half-price kids can produce centavos (50% of 1,299 is 649.50), so totals
-- can no longer be whole numbers. Existing totals keep their values.
ALTER TABLE reservations
  ALTER COLUMN total_amount TYPE NUMERIC(10,2);
