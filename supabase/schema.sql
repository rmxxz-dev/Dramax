-- DRAMAX initial schema. Run in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'member' check (role in ('member','admin','owner','developer')),
  premium_status text not null default 'free' check (premium_status in ('free','active','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.drama (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  synopsis text,
  country text not null default 'China',
  genre text[] not null default '{}',
  poster_url text,
  banner_url text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  is_premium boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  drama_id uuid not null references public.drama(id) on delete cascade,
  episode_number integer not null check (episode_number > 0),
  title text,
  video_hls_url text,
  duration_seconds integer,
  is_premium boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique(drama_id, episode_number)
);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  drama_id uuid not null references public.drama(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, drama_id)
);

create table if not exists public.watch_history (
  user_id uuid not null references public.profiles(id) on delete cascade,
  episode_id uuid not null references public.episodes(id) on delete cascade,
  progress_seconds integer not null default 0,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(user_id, episode_id)
);

alter table public.profiles enable row level security;
alter table public.drama enable row level security;
alter table public.episodes enable row level security;
alter table public.favorites enable row level security;
alter table public.watch_history enable row level security;

create or replace function public.is_platform_owner()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.profiles where id = auth.uid() and role in ('owner','developer')) $$;

create policy "profiles read self or platform owners" on public.profiles
for select using (id = auth.uid() or public.is_platform_owner());
create policy "profiles update own basic fields" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());
create policy "platform owners manage profiles" on public.profiles
for all using (public.is_platform_owner()) with check (public.is_platform_owner());

create policy "published drama readable" on public.drama
for select using (status = 'published' or public.is_platform_owner());
create policy "platform owners manage drama" on public.drama
for all using (public.is_platform_owner()) with check (public.is_platform_owner());
create policy "published episodes readable" on public.episodes
for select using (published_at is not null or public.is_platform_owner());
create policy "platform owners manage episodes" on public.episodes
for all using (public.is_platform_owner()) with check (public.is_platform_owner());

create policy "users manage own favorites" on public.favorites
for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "users manage own watch history" on public.watch_history
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, display_name, avatar_url)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- IMPORTANT: assign the two initial owner accounts manually after both users register.
-- Replace the UUIDs with the two trusted auth.users IDs; never allow public role self-escalation.
-- update public.profiles set role = 'owner' where id in ('YOUR_USER_UUID','FRIEND_USER_UUID');
