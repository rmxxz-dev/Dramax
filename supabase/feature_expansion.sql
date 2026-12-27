-- DRAMAX feature expansion: notifications, reviews, reports, promotion banners and analytics.
-- Run once in Supabase SQL Editor after schema.sql and premium_payments.sql.

begin;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  href text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);

create table if not exists public.drama_reviews (
  id uuid primary key default gen_random_uuid(),
  drama_id uuid not null references public.drama(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  review text not null default '' check (char_length(review) <= 1200),
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(drama_id,user_id)
);
create index if not exists drama_reviews_drama_idx on public.drama_reviews(drama_id,created_at desc);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  drama_id uuid references public.drama(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete cascade,
  reason text not null check (reason in ('broken_video','wrong_metadata','copyright','inappropriate','other')),
  details text not null default '' check (char_length(details) <= 1500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  constraint report_has_target check (drama_id is not null or episode_id is not null)
);
create index if not exists content_reports_status_idx on public.content_reports(status,created_at desc);

create table if not exists public.promo_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  image_url text,
  href text not null default '/premium',
  is_active boolean not null default false,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
alter table public.drama_reviews enable row level security;
alter table public.content_reports enable row level security;
alter table public.promo_banners enable row level security;

drop policy if exists notifications_self_read on public.notifications;
drop policy if exists notifications_self_update on public.notifications;
drop policy if exists notifications_manager_read on public.notifications;
create policy notifications_self_read on public.notifications for select to authenticated using(user_id=auth.uid());
create policy notifications_self_update on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy notifications_manager_read on public.notifications for select to authenticated using(public.is_platform_owner());

drop policy if exists reviews_public_read on public.drama_reviews;
drop policy if exists reviews_self_insert on public.drama_reviews;
drop policy if exists reviews_self_update on public.drama_reviews;
drop policy if exists reviews_manager_all on public.drama_reviews;
create policy reviews_public_read on public.drama_reviews for select using(is_visible or public.is_content_manager());
create policy reviews_self_insert on public.drama_reviews for insert to authenticated with check(user_id=auth.uid());
create policy reviews_self_update on public.drama_reviews for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy reviews_manager_all on public.drama_reviews for all to authenticated using(public.is_content_manager()) with check(public.is_content_manager());

drop policy if exists reports_submit on public.content_reports;
drop policy if exists reports_owner_read on public.content_reports;
drop policy if exists reports_owner_update on public.content_reports;
create policy reports_submit on public.content_reports for insert to authenticated with check(user_id=auth.uid());
create policy reports_owner_read on public.content_reports for select to authenticated using(public.is_content_manager());
create policy reports_owner_update on public.content_reports for update to authenticated using(public.is_content_manager()) with check(public.is_content_manager());

drop policy if exists banners_public_read on public.promo_banners;
drop policy if exists banners_manager_all on public.promo_banners;
create policy banners_public_read on public.promo_banners for select using(
  is_active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>now())
);
create policy banners_manager_all on public.promo_banners for all to authenticated using(public.is_content_manager()) with check(public.is_content_manager());

-- Notify customers when an Owner approves or rejects their Premium order.
create or replace function public.notify_premium_order_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved','rejected') then
    insert into public.notifications(user_id,title,body,href)
    values(
      new.user_id,
      case when new.status='approved' then 'Premium berhasil diaktifkan' else 'Pembayaran perlu diperiksa' end,
      case when new.status='approved'
        then 'Pembayaran kamu telah disetujui. Selamat menikmati DRAMAX Premium.'
        else coalesce(nullif(new.review_note,''),'Pembayaran belum dapat disetujui. Silakan periksa catatan transaksi.')
      end,
      '/purchases'
    );
  end if;
  return new;
end; $$;
drop trigger if exists premium_order_notification on public.premium_orders;
create trigger premium_order_notification after update of status on public.premium_orders
for each row execute function public.notify_premium_order_change();

grant select, update on public.notifications to authenticated;
grant select, insert, update, delete on public.drama_reviews to authenticated;
grant select, insert, update on public.content_reports to authenticated;
grant select, insert, update, delete on public.promo_banners to authenticated;
grant select on public.promo_banners to anon;

commit;
