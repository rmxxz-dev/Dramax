-- DRAMAX: manual bank/e-wallet payments + one-time new-customer Premium pricing.
-- Run once in Supabase SQL Editor. QRIS can be configured later by Owner.

alter table public.premium_packages
  add column if not exists promo_price bigint;

-- Official package prices supplied by the DRAMAX owner.
-- Existing package rows are updated below; insert only packages not already present.
-- Update matching package rows rather than creating duplicates.
update public.premium_packages p set
  price=v.normal_price, promo_price=v.promo_price,
  duration_days=v.days, is_active=true, sort_order=v.sort_order,
  updated_at=now()
from (values
 ('Premium 1 Hari',1000::bigint,1000::bigint,1,1),
 ('Premium 7 Hari',7000::bigint,5000::bigint,7,2),
 ('Premium 30 Hari',20000::bigint,15000::bigint,30,3),
 ('Premium 90 Hari',70000::bigint,65000::bigint,90,4),
 ('Premium 180 Hari',150000::bigint,100000::bigint,180,5),
 ('Premium 365 Hari',170000::bigint,150000::bigint,365,6)
) as v(name,normal_price,promo_price,days,sort_order)
where p.name=v.name;

-- Add any of the six official packages that do not already exist.
insert into public.premium_packages(name,price,promo_price,duration_days,is_active,sort_order)
select v.name,v.normal_price,v.promo_price,v.days,true,v.sort_order
from (values
 ('Premium 1 Hari',1000::bigint,1000::bigint,1,1),
 ('Premium 7 Hari',7000::bigint,5000::bigint,7,2),
 ('Premium 30 Hari',20000::bigint,15000::bigint,30,3),
 ('Premium 90 Hari',70000::bigint,65000::bigint,90,4),
 ('Premium 180 Hari',150000::bigint,100000::bigint,180,5),
 ('Premium 365 Hari',170000::bigint,150000::bigint,365,6)
) as v(name,normal_price,promo_price,days,sort_order)
where not exists(select 1 from public.premium_packages p where p.name=v.name);

-- Only accounts registered after this migration get the new-user promo.
-- Existing accounts are intentionally not backfilled into this table.
create table if not exists public.premium_new_user_promo_eligibility (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.premium_new_user_promo_eligibility enable row level security;

create or replace function public.mark_new_user_promo_eligible()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
begin
  insert into public.premium_new_user_promo_eligibility(user_id)
  values(new.id)
  on conflict(user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_promo_eligibility on auth.users;
create trigger on_auth_user_created_promo_eligibility
after insert on auth.users
for each row execute function public.mark_new_user_promo_eligible();

create or replace function public.can_use_new_user_promo()
returns boolean
language sql
stable
security definer
set search_path=public
as $$
  select auth.uid() is not null
    and exists(select 1 from public.premium_new_user_promo_eligibility e where e.user_id=auth.uid())
    and not exists(select 1 from public.premium_orders o where o.user_id=auth.uid() and o.status='approved');
$$;
revoke all on function public.can_use_new_user_promo() from public;
grant execute on function public.can_use_new_user_promo() to authenticated;

-- Manual payments are enabled now; QRIS remains optional and can be uploaded later.
update public.premium_settings
set payments_enabled=true, updated_at=now()
where id=1;

create or replace function public.create_premium_order(target_package_id uuid)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  chosen public.premium_packages%rowtype;
  enabled boolean;
  has_prior_purchase boolean;
  has_open_order boolean;
  new_id uuid;
  final_amount bigint;
begin
  if auth.uid() is null then raise exception 'Silakan login terlebih dahulu.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
  select payments_enabled into enabled from public.premium_settings where id=1;
  if coalesce(enabled,false) is not true then
    raise exception 'Pembelian Premium sedang dinonaktifkan.';
  end if;
  select * into chosen from public.premium_packages
    where id=target_package_id and is_active=true;
  if not found then raise exception 'Paket tidak tersedia.'; end if;

  select not public.can_use_new_user_promo() into has_prior_purchase;
  select exists(select 1 from public.premium_orders
    where user_id=auth.uid() and status in ('awaiting_payment','pending')) into has_open_order;
  if has_open_order then
    raise exception 'Kamu masih memiliki pesanan Premium yang belum selesai. Selesaikan atau tunggu verifikasi terlebih dahulu.';
  end if;

  final_amount:=case when has_prior_purchase then chosen.price
    else coalesce(chosen.promo_price,chosen.price) end;
  insert into public.premium_orders(user_id,package_id,package_name,duration_days,amount)
  values(auth.uid(),chosen.id,chosen.name,chosen.duration_days,final_amount)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.create_premium_order(uuid) from public;
grant execute on function public.create_premium_order(uuid) to authenticated;

-- Keep the public read and authenticated execute privileges from the original migration.
grant select on public.premium_packages, public.premium_settings to anon, authenticated;
