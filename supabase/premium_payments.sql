-- DRAMAX Premium QRIS manual-payment workflow.
-- Run this file once in Supabase SQL Editor after the GitHub changes are committed.

alter table public.profiles
  add column if not exists premium_expires_at timestamptz;

create table if not exists public.premium_settings (
  id smallint primary key default 1 check (id = 1),
  qris_path text,
  payments_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.premium_settings(id) values (1) on conflict (id) do nothing;

create table if not exists public.premium_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  price bigint not null check (price > 0),
  duration_days integer not null check (duration_days between 1 and 3650),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.premium_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid references public.premium_packages(id) on delete set null,
  package_name text not null,
  duration_days integer not null check (duration_days > 0),
  amount bigint not null check (amount > 0),
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment','pending','approved','rejected')),
  proof_path text,
  review_note text,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  premium_expires_at timestamptz
);

create index if not exists premium_orders_user_created_idx
  on public.premium_orders(user_id, created_at desc);
create index if not exists premium_orders_status_created_idx
  on public.premium_orders(status, created_at desc);

alter table public.premium_settings enable row level security;
alter table public.premium_packages enable row level security;
alter table public.premium_orders enable row level security;

drop policy if exists "premium settings read" on public.premium_settings;
drop policy if exists "premium settings owner manage" on public.premium_settings;
drop policy if exists "premium packages read" on public.premium_packages;
drop policy if exists "premium packages owner manage" on public.premium_packages;
drop policy if exists "premium orders read own or owner" on public.premium_orders;

create policy "premium settings read" on public.premium_settings
  for select to anon, authenticated using (true);
create policy "premium settings owner manage" on public.premium_settings
  for all to authenticated using (public.is_platform_owner())
  with check (public.is_platform_owner());
create policy "premium packages read" on public.premium_packages
  for select to anon, authenticated using (is_active or public.is_platform_owner());
create policy "premium packages owner manage" on public.premium_packages
  for all to authenticated using (public.is_platform_owner())
  with check (public.is_platform_owner());
create policy "premium orders read own or owner" on public.premium_orders
  for select to authenticated using (user_id = auth.uid() or public.is_platform_owner());

-- Public QRIS image; payment proofs remain private.
insert into storage.buckets(id, name, public)
values ('premium-assets', 'premium-assets', true)
on conflict (id) do update set public = true;
insert into storage.buckets(id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do update set public = false;

drop policy if exists "premium assets public read" on storage.objects;
drop policy if exists "premium assets owner upload" on storage.objects;
drop policy if exists "premium assets owner update" on storage.objects;
drop policy if exists "premium assets owner delete" on storage.objects;
drop policy if exists "payment proof owner or customer read" on storage.objects;
drop policy if exists "payment proof customer upload" on storage.objects;
drop policy if exists "payment proof owner delete" on storage.objects;

create policy "premium assets public read" on storage.objects
  for select using (bucket_id = 'premium-assets');
create policy "premium assets owner upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'premium-assets' and public.is_platform_owner()
  );
create policy "premium assets owner update" on storage.objects
  for update to authenticated using (
    bucket_id = 'premium-assets' and public.is_platform_owner()
  ) with check (bucket_id = 'premium-assets' and public.is_platform_owner());
create policy "premium assets owner delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'premium-assets' and public.is_platform_owner()
  );
create policy "payment proof owner or customer read" on storage.objects
  for select to authenticated using (
    bucket_id = 'payment-proofs'
    and (public.is_platform_owner() or (storage.foldername(name))[1] = auth.uid()::text)
  );
create policy "payment proof customer upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "payment proof owner delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'payment-proofs' and public.is_platform_owner()
  );

create or replace function public.create_premium_order(target_package_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen public.premium_packages%rowtype;
  enabled boolean;
  configured_qris text;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'Silakan login terlebih dahulu.'; end if;
  select payments_enabled, qris_path into enabled, configured_qris from public.premium_settings where id = 1;
  if coalesce(enabled, false) is not true then
    raise exception 'Pembayaran Premium sedang dinonaktifkan.';
  end if;
  if configured_qris is null or configured_qris = '' then
    raise exception 'QRIS belum diatur Owner.';
  end if;
  select * into chosen from public.premium_packages
    where id = target_package_id and is_active = true;
  if not found then raise exception 'Paket tidak tersedia.'; end if;
  insert into public.premium_orders(user_id, package_id, package_name, duration_days, amount)
  values(auth.uid(), chosen.id, chosen.name, chosen.duration_days, chosen.price)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.create_premium_order(uuid) from public;
grant execute on function public.create_premium_order(uuid) to authenticated;

create or replace function public.submit_premium_payment(target_order_id uuid, target_proof_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare current_order public.premium_orders%rowtype;
begin
  if auth.uid() is null then raise exception 'Silakan login terlebih dahulu.'; end if;
  select * into current_order from public.premium_orders
    where id = target_order_id and user_id = auth.uid() for update;
  if not found then raise exception 'Pesanan tidak ditemukan.'; end if;
  if current_order.status <> 'awaiting_payment' then
    raise exception 'Bukti pembayaran untuk pesanan ini sudah dikirim atau diproses.';
  end if;
  if split_part(target_proof_path, '/', 1) <> auth.uid()::text
     or split_part(target_proof_path, '/', 2) <> target_order_id::text then
    raise exception 'Lokasi bukti pembayaran tidak valid.';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'payment-proofs' and name = target_proof_path
  ) then raise exception 'File bukti pembayaran tidak ditemukan.'; end if;
  update public.premium_orders
  set proof_path = target_proof_path, status = 'pending', submitted_at = now()
  where id = target_order_id;
end;
$$;
revoke all on function public.submit_premium_payment(uuid,text) from public;
grant execute on function public.submit_premium_payment(uuid,text) to authenticated;

create or replace function public.review_premium_order(
  target_order_id uuid,
  decision text,
  note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_order public.premium_orders%rowtype;
  new_expiry timestamptz;
begin
  if not public.is_platform_owner() then
    raise exception 'Hanya Owner yang dapat memverifikasi pembayaran.';
  end if;
  if decision not in ('approved','rejected') then
    raise exception 'Keputusan tidak valid.';
  end if;
  select * into target_order from public.premium_orders
    where id = target_order_id for update;
  if not found then raise exception 'Transaksi tidak ditemukan.'; end if;
  if target_order.status <> 'pending' then
    raise exception 'Transaksi ini sudah pernah diproses.';
  end if;

  if decision = 'approved' then
    update public.profiles
    set premium_status = 'active',
        premium_expires_at = greatest(
          coalesce(premium_expires_at, now()), now()
        ) + make_interval(days => target_order.duration_days),
        updated_at = now()
    where id = target_order.user_id
    returning premium_expires_at into new_expiry;
    update public.premium_orders
    set status = 'approved', review_note = nullif(left(coalesce(note,''),500),''),
        reviewed_at = now(), reviewed_by = auth.uid(),
        premium_expires_at = new_expiry
    where id = target_order_id;
  else
    update public.premium_orders
    set status = 'rejected', review_note = nullif(left(coalesce(note,''),500),''),
        reviewed_at = now(), reviewed_by = auth.uid()
    where id = target_order_id;
  end if;
end;
$$;
revoke all on function public.review_premium_order(uuid,text,text) from public;
grant execute on function public.review_premium_order(uuid,text,text) to authenticated;

create or replace function public.sync_my_premium_expiry()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare resulting_status text;
begin
  if auth.uid() is null then raise exception 'Silakan login terlebih dahulu.'; end if;
  update public.profiles
  set premium_status = 'expired', updated_at = now()
  where id = auth.uid()
    and premium_status = 'active'
    and premium_expires_at is not null
    and premium_expires_at <= now();
  select premium_status into resulting_status from public.profiles where id = auth.uid();
  return coalesce(resulting_status, 'free');
end;
$$;
revoke all on function public.sync_my_premium_expiry() from public;
grant execute on function public.sync_my_premium_expiry() to authenticated;

create or replace function public.has_active_premium(target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when target_user_id = auth.uid() or public.is_platform_owner() then exists (
      select 1 from public.profiles p
      where p.id = target_user_id
        and p.premium_status = 'active'
        and (p.premium_expires_at is null or p.premium_expires_at > now())
    )
    else false
  end;
$$;
revoke all on function public.has_active_premium(uuid) from public;
grant execute on function public.has_active_premium(uuid) to anon, authenticated;

-- Ensure the protected stream table exists even if the latest base schema
-- was not fully applied in this Supabase project.
create table if not exists public.episode_streams (
  episode_id uuid primary key references public.episodes(id) on delete cascade,
  video_hls_url text not null,
  created_at timestamptz not null default now()
);
alter table public.episode_streams enable row level security;

-- Preserve legacy stream URLs when the old episodes column still exists.
do $migration$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'episodes'
      and column_name = 'video_hls_url'
  ) then
    execute $copy$
      insert into public.episode_streams(episode_id, video_hls_url)
      select id, video_hls_url from public.episodes
      where video_hls_url is not null and video_hls_url <> ''
      on conflict (episode_id) do update
        set video_hls_url = excluded.video_hls_url
    $copy$;
  end if;
end $migration$;

drop policy if exists "episode_streams_entitled_read" on public.episode_streams;
drop policy if exists "episode_streams_manager_write" on public.episode_streams;
create policy "episode_streams_manager_write" on public.episode_streams
for all to authenticated
using (public.is_content_manager())
with check (public.is_content_manager());

create policy "episode_streams_entitled_read" on public.episode_streams
for select using (
  public.is_content_manager()
  or exists (
    select 1 from public.episodes e
    where e.id = episode_streams.episode_id
      and e.published_at is not null
      and (
        not e.is_premium
        or public.has_active_premium(auth.uid())
      )
  )
);

-- Customers cannot directly create, alter, or approve orders. RPCs above are the only write path.


-- PostgREST table privileges; Premium row access remains restricted by RLS.
grant usage on schema public to anon, authenticated;
grant select on public.premium_settings, public.premium_packages to anon, authenticated;
grant update on public.premium_settings to authenticated;
grant insert, update, delete on public.premium_packages to authenticated;
grant select on public.premium_orders to authenticated;
