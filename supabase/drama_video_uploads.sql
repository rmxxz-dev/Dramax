-- DRAMAX private MP4 episode uploads.
-- Run this once in Supabase SQL Editor.
begin;

insert into storage.buckets (id, name, public)
values ('drama-videos', 'drama-videos', false)
on conflict (id) do update set public = false;

create or replace function public.can_access_episode_video(target_object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_content_manager() or exists (
    select 1
    from public.episode_streams es
    join public.episodes e on e.id = es.episode_id
    where es.video_hls_url = target_object_name
      and e.published_at is not null
      and (
        not e.is_premium
        or public.has_active_premium(auth.uid())
      )
  );
$$;

revoke all on function public.can_access_episode_video(text) from public;
grant execute on function public.can_access_episode_video(text) to anon, authenticated;

drop policy if exists "drama videos public read" on storage.objects;
drop policy if exists "drama videos manager upload" on storage.objects;
drop policy if exists "drama videos manager update" on storage.objects;
drop policy if exists "drama videos manager delete" on storage.objects;
drop policy if exists "drama videos entitled read" on storage.objects;

create policy "drama videos entitled read"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'drama-videos'
  and public.can_access_episode_video(name)
);

create policy "drama videos manager upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'drama-videos'
  and public.is_content_manager()
);

create policy "drama videos manager update"
on storage.objects for update to authenticated
using (
  bucket_id = 'drama-videos'
  and public.is_content_manager()
)
with check (
  bucket_id = 'drama-videos'
  and public.is_content_manager()
);

create policy "drama videos manager delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'drama-videos'
  and public.is_content_manager()
);

commit;
