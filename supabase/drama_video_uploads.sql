-- DRAMAX direct MP4 episode uploads.
-- Run this once in Supabase SQL Editor.
begin;
insert into storage.buckets (id, name, public)
values ('drama-videos', 'drama-videos', true)
on conflict (id) do update set public = true;
drop policy if exists "drama videos public read" on storage.objects;
drop policy if exists "drama videos manager upload" on storage.objects;
drop policy if exists "drama videos manager update" on storage.objects;
drop policy if exists "drama videos manager delete" on storage.objects;
create policy "drama videos public read" on storage.objects for select
using (bucket_id = 'drama-videos');
create policy "drama videos manager upload" on storage.objects for insert to authenticated
with check (bucket_id = 'drama-videos' and public.is_content_manager());
create policy "drama videos manager update" on storage.objects for update to authenticated
using (bucket_id = 'drama-videos' and public.is_content_manager())
with check (bucket_id = 'drama-videos' and public.is_content_manager());
create policy "drama videos manager delete" on storage.objects for delete to authenticated
using (bucket_id = 'drama-videos' and public.is_content_manager());
commit;
