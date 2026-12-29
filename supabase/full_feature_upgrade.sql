-- DRAMAX full feature upgrade (additive migration)
begin;
-- Run once in Supabase SQL Editor after the existing schema and Premium migrations.
-- This migration is additive and preserves existing tables and data.

create sequence if not exists public.dramax_member_number_seq;

alter table public.profiles
  add column if not exists member_number text,
  add column if not exists member_since timestamptz not null default now();

update public.profiles
set member_number = 'DRX-' || lpad(nextval('public.dramax_member_number_seq')::text, 6, '0')
where member_number is null;

update public.profiles
set member_since = created_at
where created_at is not null;

create unique index if not exists profiles_member_number_unique
  on public.profiles(member_number);

create or replace function public.assign_dramax_member_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.member_number is null or new.member_number = '' then
    new.member_number := 'DRX-' || lpad(nextval('public.dramax_member_number_seq')::text, 6, '0');
  end if;
  if new.member_since is null then new.member_since := now(); end if;
  return new;
end;
$$;

drop trigger if exists profiles_assign_member_number on public.profiles;
create trigger profiles_assign_member_number
before insert on public.profiles
for each row execute function public.assign_dramax_member_number();

-- User reviews: one review per account and drama.
create table if not exists public.drama_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  drama_id uuid not null references public.drama(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review_text text check (char_length(coalesce(review_text, '')) <= 1200),
  status text not null default 'published' check (status in ('published','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, drama_id)
);
create index if not exists drama_reviews_drama_idx
  on public.drama_reviews(drama_id, created_at desc);
-- Compatibility with the original review UI/schema from feature_expansion.sql.
-- Keep the existing review and is_visible columns while adding the newer aliases.
alter table public.drama_reviews
  add column if not exists review text not null default '',
  add column if not exists is_visible boolean not null default true,
  add column if not exists review_text text,
  add column if not exists status text not null default 'published';
update public.drama_reviews
set review_text = review
where review_text is null and review is not null;
update public.drama_reviews
set status = case when is_visible then 'published' else 'hidden' end
where status is distinct from case when is_visible then 'published' else 'hidden' end;
alter table public.drama_reviews enable row level security;
drop policy if exists "reviews published readable" on public.drama_reviews;
drop policy if exists "reviews own insert" on public.drama_reviews;
drop policy if exists "reviews own update" on public.drama_reviews;
drop policy if exists "reviews manager manage" on public.drama_reviews;
create policy "reviews published readable" on public.drama_reviews
  for select using (is_visible or user_id = auth.uid() or public.is_content_manager());
create policy "reviews own insert" on public.drama_reviews
  for insert to authenticated with check (user_id = auth.uid());
create policy "reviews own update" on public.drama_reviews
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reviews manager manage" on public.drama_reviews
  for all to authenticated using (public.is_content_manager())
  with check (public.is_content_manager());
-- Prevent members from un-hiding their own moderated reviews.
create or replace function public.guard_dramax_review_moderation()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and not public.is_content_manager() then
    new.is_visible := true;
    new.status := 'published';
  elsif tg_op = 'UPDATE'
     and (new.is_visible is distinct from old.is_visible or new.status is distinct from old.status)
     and not public.is_content_manager() then
    raise exception 'Only DRAMAX moderators can change review visibility.';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_dramax_review_moderation on public.drama_reviews;
create trigger guard_dramax_review_moderation
before insert or update on public.drama_reviews
for each row execute function public.guard_dramax_review_moderation();

grant select, insert, update, delete on public.drama_reviews to authenticated;

-- Admin/Owner announcements and scheduled releases.
create table if not exists public.site_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  body text not null check (char_length(body) between 2 and 2000),
  href text,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.site_announcements enable row level security;
drop policy if exists "active announcements readable" on public.site_announcements;
drop policy if exists "managers manage announcements" on public.site_announcements;
create policy "active announcements readable" on public.site_announcements
  for select using (is_active or public.is_content_manager());
create policy "managers manage announcements" on public.site_announcements
  for all to authenticated using (public.is_content_manager())
  with check (public.is_content_manager());
grant select, insert, update, delete on public.site_announcements to authenticated;

create table if not exists public.release_schedule (
  id uuid primary key default gen_random_uuid(),
  drama_id uuid references public.drama(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  description text,
  scheduled_for timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','released','cancelled')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (drama_id is not null or episode_id is not null)
);
create index if not exists release_schedule_date_idx
  on public.release_schedule(scheduled_for);
alter table public.release_schedule enable row level security;
drop policy if exists "release schedule readable" on public.release_schedule;
drop policy if exists "managers manage release schedule" on public.release_schedule;
create policy "release schedule readable" on public.release_schedule
  for select using (status = 'scheduled' or public.is_content_manager());
create policy "managers manage release schedule" on public.release_schedule
  for all to authenticated using (public.is_content_manager())
  with check (public.is_content_manager());
grant select, insert, update, delete on public.release_schedule to authenticated;

-- Auditable management actions.
create table if not exists public.admin_activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_activity_logs_created_idx
  on public.admin_activity_logs(created_at desc);
alter table public.admin_activity_logs enable row level security;
drop policy if exists "owners read admin activity" on public.admin_activity_logs;
drop policy if exists "managers insert admin activity" on public.admin_activity_logs;
create policy "owners read admin activity" on public.admin_activity_logs
  for select to authenticated using (public.is_platform_owner());
create policy "managers insert admin activity" on public.admin_activity_logs
  for insert to authenticated with check (public.is_content_manager());
grant select, insert on public.admin_activity_logs to authenticated;

-- Notifications are reused by the account center and mass-broadcast feature.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  href text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx
  on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "notifications read own" on public.notifications;
drop policy if exists "notifications owner insert" on public.notifications;
drop policy if exists "notifications owner manage" on public.notifications;
create policy "notifications read own" on public.notifications
  for select to authenticated using (user_id = auth.uid() or public.is_platform_owner());
create policy "notifications owner insert" on public.notifications
  for insert to authenticated with check (public.is_platform_owner());
create policy "notifications owner manage" on public.notifications
  for all to authenticated using (public.is_platform_owner())
  with check (public.is_platform_owner());
grant select, insert, update, delete on public.notifications to authenticated;

-- Secure mass notification RPC. Only platform Owners/Developers can broadcast.
create or replace function public.owner_broadcast_notification(
  target_title text,
  target_body text,
  target_href text default null
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare inserted_count integer;
begin
  if not public.is_platform_owner() then
    raise exception 'Hanya Owner yang dapat mengirim notifikasi massal.';
  end if;
  if char_length(trim(coalesce(target_title, ''))) not between 2 and 120
     or char_length(trim(coalesce(target_body, ''))) not between 2 and 2000 then
    raise exception 'Judul atau isi notifikasi tidak valid.';
  end if;
  insert into public.notifications(user_id, title, body, href, is_read, created_at)
  select p.id, trim(target_title), trim(target_body), nullif(trim(target_href), ''), false, now()
  from public.profiles p;
  get diagnostics inserted_count = row_count;
  insert into public.admin_activity_logs(actor_id, action, target_type, details)
  values(auth.uid(), 'broadcast_notification', 'users',
    jsonb_build_object('recipient_count', inserted_count, 'title', trim(target_title)));
  return inserted_count;
end;
$$;
revoke all on function public.owner_broadcast_notification(text,text,text) from public;
grant execute on function public.owner_broadcast_notification(text,text,text) to authenticated;

-- Safe public member-card verification. No email, private profile fields, or account ID.
create or replace function public.verify_dramax_member_card(target_member_number text)
returns table (
  display_name text,
  member_number text,
  role text,
  premium_status text,
  premium_expires_at timestamptz,
  member_since timestamptz,
  avatar_url text,
  card_status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.display_name,
    p.member_number,
    case when p.role in ('owner','developer') then 'Owner' else 'Member' end,
    p.premium_status,
    p.premium_expires_at,
    p.member_since,
    p.avatar_url,
    'active'
  from public.profiles p
  where p.member_number = upper(trim(target_member_number))
  limit 1;
$$;
revoke all on function public.verify_dramax_member_card(text) from public;
grant execute on function public.verify_dramax_member_card(text) to anon, authenticated;

-- Keep profile photo URLs scoped to the authenticated user's own avatar folder.
create or replace function public.update_my_profile(
  p_display_name text,
  p_avatar_url text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare current_avatar text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;
  select avatar_url into current_avatar
  from public.profiles where id = auth.uid();
  if p_avatar_url is distinct from current_avatar
     and p_avatar_url is not null
     and position('/storage/v1/object/public/profile-avatars/' || auth.uid()::text || '/' in p_avatar_url) = 0 then
    raise exception 'Avatar URL must belong to the authenticated account.';
  end if;
  update public.profiles
  set display_name = left(trim(coalesce(p_display_name, 'Member DRAMAX')), 80),
      avatar_url = p_avatar_url,
      updated_at = now()
  where id = auth.uid();
end;
$$;
revoke all on function public.update_my_profile(text,text) from public;
grant execute on function public.update_my_profile(text,text) to authenticated;

-- Profile photo bucket: private per-user upload namespace, public read for card display.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('profile-avatars', 'profile-avatars', true, 5242880,
  array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true, file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "profile avatars public read" on storage.objects;
drop policy if exists "profile avatars own insert" on storage.objects;
drop policy if exists "profile avatars own update" on storage.objects;
drop policy if exists "profile avatars own delete" on storage.objects;
create policy "profile avatars public read" on storage.objects
  for select using (bucket_id = 'profile-avatars');
create policy "profile avatars own insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "profile avatars own update" on storage.objects
  for update to authenticated using (
    bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "profile avatars own delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Existing notification table is reused; do not replace its schema or policies.

commit;
