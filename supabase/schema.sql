-- DRAMAX secure schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,display_name text,avatar_url text,role text not null default 'member' check(role in ('member','admin','owner','developer')),premium_status text not null default 'free' check(premium_status in ('free','active','expired')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.drama(id uuid primary key default gen_random_uuid(),title text not null,synopsis text,country text not null default 'China',genre text[] not null default '{}',poster_url text,banner_url text,status text not null default 'draft' check(status in ('draft','published','archived')),is_premium boolean not null default false,created_by uuid references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.episodes(id uuid primary key default gen_random_uuid(),drama_id uuid not null references public.drama(id) on delete cascade,episode_number integer not null check(episode_number>0),title text,video_hls_url text,duration_seconds integer,is_premium boolean not null default false,published_at timestamptz,created_at timestamptz not null default now(),unique(drama_id,episode_number));
create table if not exists public.episode_streams(episode_id uuid primary key references public.episodes(id) on delete cascade,video_hls_url text not null,created_at timestamptz not null default now());
create table if not exists public.favorites(user_id uuid not null references public.profiles(id) on delete cascade,drama_id uuid not null references public.drama(id) on delete cascade,created_at timestamptz not null default now(),primary key(user_id,drama_id));
create table if not exists public.watch_history(user_id uuid not null references public.profiles(id) on delete cascade,episode_id uuid not null references public.episodes(id) on delete cascade,progress_seconds integer not null default 0 check(progress_seconds>=0),completed boolean not null default false,updated_at timestamptz not null default now(),primary key(user_id,episode_id));
create index if not exists drama_status_idx on public.drama(status);
create index if not exists episodes_drama_idx on public.episodes(drama_id,episode_number);
create index if not exists watch_history_user_idx on public.watch_history(user_id,updated_at desc);
alter table public.profiles enable row level security;alter table public.drama enable row level security;alter table public.episodes enable row level security;alter table public.favorites enable row level security;alter table public.watch_history enable row level security;
create or replace function public.is_platform_owner() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('owner','developer')) $$;
create or replace function public.is_content_manager() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('owner','developer','admin')) $$;
drop policy if exists "profiles read self or platform owners" on public.profiles;drop policy if exists "profiles update own basic fields" on public.profiles;drop policy if exists "platform owners manage profiles" on public.profiles;drop policy if exists "published drama readable" on public.drama;drop policy if exists "platform owners manage drama" on public.drama;drop policy if exists "published episodes readable" on public.episodes;drop policy if exists "platform owners manage episodes" on public.episodes;drop policy if exists "users manage own favorites" on public.favorites;drop policy if exists "users manage own watch history" on public.watch_history;
drop policy if exists "profiles_select_self_or_owner" on public.profiles;drop policy if exists "profiles_owner_all" on public.profiles;drop policy if exists "drama_read_published" on public.drama;drop policy if exists "drama_admin_all" on public.drama;drop policy if exists "episodes_read_published" on public.episodes;drop policy if exists "episodes_admin_all" on public.episodes;drop policy if exists "favorites_self_all" on public.favorites;drop policy if exists "history_self_all" on public.watch_history;
create policy "profiles_select_self_or_owner" on public.profiles for select using(id=auth.uid() or public.is_platform_owner());
drop policy if exists "profiles_admin_read" on public.profiles;
create policy "profiles_admin_read" on public.profiles for select using(public.is_content_manager());
create policy "profiles_owner_all" on public.profiles for all using(public.is_platform_owner()) with check(public.is_platform_owner());
create policy "drama_read_published" on public.drama for select using(status='published' or public.is_content_manager());
create policy "drama_admin_all" on public.drama for all using(public.is_content_manager()) with check(public.is_content_manager());
create policy "episodes_read_published" on public.episodes for select using(published_at is not null or public.is_content_manager());
create policy "episodes_admin_all" on public.episodes for all using(public.is_content_manager()) with check(public.is_content_manager());
create policy "favorites_self_all" on public.favorites for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "history_self_all" on public.watch_history for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create or replace function public.update_my_profile(p_display_name text,p_avatar_url text default null) returns void language plpgsql security definer set search_path=public as $$ begin update public.profiles set display_name=left(p_display_name,80),avatar_url=p_avatar_url,updated_at=now() where id=auth.uid(); end; $$;
revoke all on function public.update_my_profile(text,text) from public;grant execute on function public.update_my_profile(text,text) to authenticated;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,display_name,avatar_url) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'),new.raw_user_meta_data->>'avatar_url') on conflict(id) do nothing;return new;end; $$;
drop trigger if exists on_auth_user_created on auth.users;create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
-- After both trusted accounts register and verify, use their auth.users UUIDs:
-- update public.profiles set role='owner' where id in ('FIRST_OWNER_UUID','SECOND_OWNER_UUID');
-- Never expose the service-role key or let public signup select a privileged role.


-- Protected stream URLs: metadata can be listed, but the actual playback URL
-- is only readable by entitled viewers or content managers.
create table if not exists public.episode_streams(
  episode_id uuid primary key references public.episodes(id) on delete cascade,
  video_hls_url text not null,
  created_at timestamptz not null default now()
);
alter table public.episode_streams enable row level security;
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='episodes' and column_name='video_hls_url'
  ) then
    insert into public.episode_streams(episode_id,video_hls_url)
    select id,video_hls_url from public.episodes
    where video_hls_url is not null and video_hls_url <> ''
    on conflict(episode_id) do update set video_hls_url=excluded.video_hls_url;
    alter table public.episodes drop column video_hls_url;
  end if;
end $$;
drop policy if exists "episode_streams_entitled_read" on public.episode_streams;
drop policy if exists "episode_streams_manager_write" on public.episode_streams;
create policy "episode_streams_entitled_read" on public.episode_streams
for select using (
  public.is_content_manager()
  or exists (
    select 1 from public.episodes e
    where e.id=episode_streams.episode_id
      and e.published_at is not null
      and (
        not e.is_premium
        or exists (
          select 1 from public.profiles p
          where p.id=auth.uid() and p.premium_status='active'
        )
      )
  )
);
create policy "episode_streams_manager_write" on public.episode_streams
for all using(public.is_content_manager())
with check(public.is_content_manager());


-- Account directory and secure owner-managed access controls.
alter table public.profiles add column if not exists email text;
update public.profiles p set email=u.email
from auth.users u where u.id=p.id and (p.email is null or p.email<>u.email);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,email,display_name,avatar_url)
  values(new.id,new.email,
    coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url')
  on conflict(id) do update set email=excluded.email;
  return new;
end; $$;

create or replace function public.owner_update_account(
  target_user_id uuid,
  target_role text,
  target_premium_status text
) returns void
language plpgsql security definer set search_path=public as $$
declare current_role text;
begin
  if not public.is_platform_owner() then
    raise exception 'Hanya Owner yang dapat mengubah akses akun.';
  end if;
  if target_role not in ('member','admin','owner','developer') then
    raise exception 'Role tidak valid.';
  end if;
  if target_premium_status not in ('free','active','expired') then
    raise exception 'Status Premium tidak valid.';
  end if;
  if target_user_id=auth.uid() and target_role not in ('owner','developer') then
    raise exception 'Owner tidak dapat menurunkan akses akunnya sendiri.';
  end if;
  select role into current_role from public.profiles where id=target_user_id for update;
  if current_role is null then raise exception 'Akun tidak ditemukan.'; end if;
  if current_role='owner' and target_role<>'owner' then
    raise exception 'Akun Owner setara tidak dapat diturunkan melalui dashboard.';
  end if;
  update public.profiles
  set role=target_role,premium_status=target_premium_status,updated_at=now()
  where id=target_user_id;
end; $$;
revoke all on function public.owner_update_account(uuid,text,text) from public;
grant execute on function public.owner_update_account(uuid,text,text) to authenticated;


-- PostgREST table privileges (RLS policies above still restrict row access).
grant usage on schema public to anon, authenticated;
grant select on public.drama, public.episodes to anon, authenticated;
grant insert, update, delete on public.drama, public.episodes to authenticated;
grant select, insert, update, delete on public.favorites, public.watch_history to authenticated;
grant select, insert, update, delete on public.episode_streams to authenticated;
grant select on public.profiles to authenticated;
