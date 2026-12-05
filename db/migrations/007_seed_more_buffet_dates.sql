-- Full "December to Remember" dinner buffet schedule, Dec 18 to Jan 2.
-- Dec 24, 25, 30 and 31 were seeded in 004; ON CONFLICT keeps this safe to re-run.
INSERT INTO buffet_dates (date, label)
VALUES
  ('2026-12-18', 'December 18, 2026'),
  ('2026-12-19', 'December 19, 2026'),
  ('2026-12-20', 'December 20, 2026'),
  ('2026-12-21', 'December 21, 2026'),
  ('2026-12-22', 'December 22, 2026'),
  ('2026-12-23', 'December 23, 2026'),
  ('2026-12-24', 'December 24, 2026'),
  ('2026-12-25', 'December 25, 2026'),
  ('2026-12-26', 'December 26, 2026'),
  ('2026-12-27', 'December 27, 2026'),
  ('2026-12-28', 'December 28, 2026'),
  ('2026-12-29', 'December 29, 2026'),
  ('2026-12-30', 'December 30, 2026'),
  ('2026-12-31', 'December 31, 2026'),
  ('2027-01-01', 'January 1, 2027'),
  ('2027-01-02', 'January 2, 2027')
ON CONFLICT (date) DO NOTHING;
