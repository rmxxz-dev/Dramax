-- DRAMAX: katalog animasi dan komedi Indonesia dari sumber resmi.
-- Jalankan sekali di Supabase SQL Editor setelah kode katalog berhasil deploy.
alter table public.drama
  add column if not exists official_watch_url text;

update public.drama
set official_watch_url = 'https://md.manojpunjabi.com/adit-sopo-jarwo-e59-jarwo-telat-jarwo-hebat/',
    synopsis = coalesce(synopsis, 'Serial animasi komedi keluarga Indonesia tentang persahabatan Adit dan teman-temannya serta kejadian lucu bersama Sopo dan Jarwo. Tonton melalui sumber resmi MD Animation.'),
    country = 'Indonesia',
    genre = array['Animasi','Komedi','Keluarga'],
    status = 'published'
where title = 'Adit & Sopo Jarwo';

insert into public.drama
  (title, synopsis, country, genre, status, is_premium, official_watch_url)
select
  'Adit & Sopo Jarwo',
  'Serial animasi komedi keluarga Indonesia tentang persahabatan Adit dan teman-temannya serta kejadian lucu bersama Sopo dan Jarwo. Tonton melalui sumber resmi MD Animation.',
  'Indonesia',
  array['Animasi','Komedi','Keluarga'],
  'published',
  false,
  'https://md.manojpunjabi.com/adit-sopo-jarwo-e59-jarwo-telat-jarwo-hebat/'
where not exists (select 1 from public.drama where title = 'Adit & Sopo Jarwo');

update public.drama
set official_watch_url = 'https://www.youtube.com/watch?v=AV1Q7cpHDks',
    synopsis = coalesce(synopsis, 'Program komedi Indonesia dari TRANS7 OFFICIAL. Tonton episode lengkap melalui kanal resmi TRANS7.'),
    country = 'Indonesia',
    genre = array['Komedi','Indonesia','Keluarga'],
    status = 'published'
where title = 'Bocah Ngapa(k) Ya';

insert into public.drama
  (title, synopsis, country, genre, status, is_premium, official_watch_url)
select
  'Bocah Ngapa(k) Ya',
  'Program komedi Indonesia dari TRANS7 OFFICIAL. Tonton episode lengkap melalui kanal resmi TRANS7.',
  'Indonesia',
  array['Komedi','Indonesia','Keluarga'],
  'published',
  false,
  'https://www.youtube.com/watch?v=AV1Q7cpHDks'
where not exists (select 1 from public.drama where title = 'Bocah Ngapa(k) Ya');
