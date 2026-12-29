-- DRAMAX: katalog animasi dan komedi Indonesia dari sumber resmi.
-- Jalankan sekali di Supabase SQL Editor setelah kode katalog berhasil deploy.
alter table public.drama
  add column if not exists official_watch_url text;

insert into public.drama
  (title, synopsis, country, genre, status, is_premium, official_watch_url)
values
  (
    'Adit & Sopo Jarwo',
    'Serial animasi komedi keluarga Indonesia tentang persahabatan Adit dan teman-temannya serta kejadian lucu bersama Sopo dan Jarwo. Tonton melalui sumber resmi MD Animation.',
    'Indonesia',
    array['Animasi','Komedi','Keluarga'],
    'published',
    false,
    'https://md.manojpunjabi.com/adit-sopo-jarwo-e59-jarwo-telat-jarwo-hebat/'
  ),
  (
    'Bocah Ngapa(k) Ya',
    'Program komedi Indonesia dari TRANS7 OFFICIAL. Tonton episode lengkap melalui kanal resmi TRANS7.',
    'Indonesia',
    array['Komedi','Indonesia','Keluarga'],
    'published',
    false,
    'https://www.youtube.com/watch?v=AV1Q7cpHDks'
  );

-- Hindari duplikasi judul jika migrasi dijalankan ulang.
delete from public.drama a
using public.drama b
where a.title = b.title
  and a.created_at > b.created_at
  and a.official_watch_url is not null;
