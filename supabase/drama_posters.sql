-- DRAMAX public poster uploads. Run once in Supabase SQL Editor.
begin;

insert into storage.buckets (id, name, public)
values ('drama-posters', 'drama-posters', true)
on conflict (id) do update set public = true;

drop policy if exists "drama posters public read" on storage.objects;
drop policy if exists "drama posters manager upload" on storage.objects;
drop policy if exists "drama posters manager update" on storage.objects;
drop policy if exists "drama posters manager delete" on storage.objects;

create policy "drama posters public read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'drama-posters');

create policy "drama posters manager upload"
on storage.objects for insert to authenticated
with check (bucket_id = 'drama-posters' and public.is_content_manager());

create policy "drama posters manager update"
on storage.objects for update to authenticated
using (bucket_id = 'drama-posters' and public.is_content_manager())
with check (bucket_id = 'drama-posters' and public.is_content_manager());

create policy "drama posters manager delete"
on storage.objects for delete to authenticated
using (bucket_id = 'drama-posters' and public.is_content_manager());

commit;
