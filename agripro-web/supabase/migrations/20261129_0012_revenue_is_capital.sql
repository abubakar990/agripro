-- Sale of a fixed asset (e.g. the farm car) is cash coming in, but it is not operating
-- income, so it is kept out of the P&L the same way expenses.is_capital keeps capital
-- purchases out. It still counts in the Roznamcha and cash in hand.
ALTER TABLE public.revenue ADD COLUMN IF NOT EXISTS is_capital boolean NOT NULL DEFAULT false;
