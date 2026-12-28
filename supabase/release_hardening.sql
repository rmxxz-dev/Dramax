-- DRAMAX production hardening.
-- Safe to run more than once after premium_payments.sql and finalize_platform.sql.

begin;

-- Payment evidence must remain private and accept only the formats used by the UI.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  8388608,
  array['image/jpeg','image/png','image/webp','application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = 8388608,
    allowed_mime_types = excluded.allowed_mime_types;

-- QRIS assets are public to customers, but uploads remain Owner-only via Storage RLS.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'premium-assets',
  'premium-assets',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = excluded.allowed_mime_types;

-- Customers can read only their own orders (or Owner-visible orders via RLS).
-- All order writes must go through the SECURITY DEFINER RPCs so browser clients
-- cannot change amounts, status, approval timestamps, or premium expiry directly.
revoke insert, update, delete, truncate, references, trigger
on table public.premium_orders from anon, authenticated;
grant select on table public.premium_orders to authenticated;

commit;
