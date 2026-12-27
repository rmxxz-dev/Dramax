-- DRAMAX final hardening + real viewing analytics.
-- Safe to run after schema.sql, premium_payments.sql and feature_expansion.sql.

begin;

-- A customer may mark only their own notification as read; they cannot edit
-- its title, body, destination, owner, or timestamp.
drop policy if exists notifications_self_update on public.notifications;
revoke update on public.notifications from authenticated;
grant select on public.notifications to authenticated;

create or replace function public.mark_my_notifications_read(target_notification_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare changed_count integer;
begin
  if auth.uid() is null then raise exception 'Silakan login terlebih dahulu.'; end if;
  update public.notifications
     set is_read = true
   where user_id = auth.uid()
     and is_read = false
     and (target_notification_id is null or id = target_notification_id);
  get diagnostics changed_count = row_count;
  return changed_count;
end;
$$;
revoke all on function public.mark_my_notifications_read(uuid) from public;
grant execute on function public.mark_my_notifications_read(uuid) to authenticated;

-- One event is recorded when a video actually begins playing.
create table if not exists public.episode_view_events (
  id bigint generated always as identity primary key,
  episode_id uuid not null references public.episodes(id) on delete cascade,
  viewer_id uuid references auth.users(id) on delete set null,
  view_key uuid not null,
  created_at timestamptz not null default now(),
  unique (episode_id, view_key)
);
create index if not exists episode_view_events_created_idx
  on public.episode_view_events(created_at desc);
create index if not exists episode_view_events_episode_idx
  on public.episode_view_events(episode_id, created_at desc);
alter table public.episode_view_events enable row level security;
drop policy if exists episode_views_owner_read on public.episode_view_events;
create policy episode_views_owner_read
  on public.episode_view_events for select to authenticated
  using (public.is_platform_owner());
grant select on public.episode_view_events to authenticated;

create or replace function public.record_episode_view(
  target_episode_id uuid,
  target_view_key uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  episode_is_premium boolean;
  episode_is_published boolean;
  drama_is_published boolean;
begin
  if target_view_key is null then raise exception 'Kunci tontonan tidak valid.'; end if;
  select e.is_premium, (e.published_at is not null), (d.status = 'published')
    into episode_is_premium, episode_is_published, drama_is_published
  from public.episodes e
  join public.drama d on d.id = e.drama_id
  where e.id = target_episode_id;

  if not found or not coalesce(episode_is_published,false)
     or not coalesce(drama_is_published,false) then
    raise exception 'Episode tidak tersedia.';
  end if;
  if not public.is_content_manager() then
    if episode_is_premium and not public.has_active_premium(auth.uid()) then
      raise exception 'Akses Premium diperlukan.';
    end if;
  end if;

  insert into public.episode_view_events(episode_id, viewer_id, view_key)
  values(target_episode_id, auth.uid(), target_view_key)
  on conflict (episode_id, view_key) do nothing;
end;
$$;
revoke all on function public.record_episode_view(uuid,uuid) from public;
grant execute on function public.record_episode_view(uuid,uuid) to anon, authenticated;

create or replace function public.owner_analytics_summary()
returns table (
  total_views bigint,
  unique_viewers bigint,
  approved_orders bigint,
  approved_revenue numeric,
  pending_orders bigint,
  registered_users bigint,
  published_dramas bigint,
  published_episodes bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Hanya Owner yang dapat melihat analitik.';
  end if;
  return query
  select
    (select count(*) from public.episode_view_events),
    (select count(distinct coalesce(viewer_id::text, view_key::text)) from public.episode_view_events),
    (select count(*) from public.premium_orders where status = 'approved'),
    (select coalesce(sum(amount),0)::numeric from public.premium_orders where status = 'approved'),
    (select count(*) from public.premium_orders where status = 'pending'),
    (select count(*) from public.profiles),
    (select count(*) from public.drama where status = 'published'),
    (select count(*) from public.episodes e join public.drama d on d.id=e.drama_id where e.published_at is not null and d.status='published');
end;
$$;
revoke all on function public.owner_analytics_summary() from public;
grant execute on function public.owner_analytics_summary() to authenticated;

commit;
