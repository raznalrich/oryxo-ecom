-- Delivery tracking for the public "Track your order" page and the admin order screen.
-- orders.tracking = { carrier, number, url, location, eta, events: [{ at, status, location, note }] }
-- Also adds the status 'out_for_delivery'. Idempotent: safe to run more than once.
alter table public.orders add column if not exists tracking jsonb;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'in_production', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'));
