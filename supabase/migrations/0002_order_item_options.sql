-- Designer options per order line: style (printed/embroidered), colour, material, delivery notes, printing fee.
-- Idempotent: safe to run even if 0001 already contains the column.
alter table public.order_items add column if not exists options jsonb;
