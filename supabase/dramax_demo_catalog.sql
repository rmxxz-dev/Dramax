-- DRAMAX playback demo catalog.
-- Run once in Supabase SQL Editor. These are clearly labeled demo titles,
-- not real DRAMAX productions. Both source films are Blender open movies.
-- Big Buck Bunny: ~9m56s, Creative Commons Attribution 3.0.
-- Sintel: ~14m48s, Creative Commons Attribution 3.0.
-- Delete these demo dramas from the Owner dashboard after playback testing.

begin;

insert into public.drama
  (id, title, synopsis, country, genre, status, is_premium)
values
  (
    'd2a00000-0000-4000-8000-000000000001',
    'DEMO — Big Buck Bunny',
    'Konten demonstrasi DRAMAX untuk menguji pemutaran video, durasi, kontrol player, dan riwayat tontonan. Film animasi sumber terbuka dari Blender Foundation.',
    'Internasional',
    array['Animasi','Komedi','Demo'],
    'published',
    false
  ),
  (
    'd2a00000-0000-4000-8000-000000000002',
    'DEMO — Sintel',
    'Konten demonstrasi DRAMAX untuk menguji pemutaran video berdurasi lebih panjang. Film animasi sumber terbuka dari Blender Foundation.',
    'Internasional',
    array['Animasi','Petualangan','Demo'],
    'published',
    false
  )
on conflict (id) do update set
  title=excluded.title,
  synopsis=excluded.synopsis,
  country=excluded.country,
  genre=excluded.genre,
  status='published',
  is_premium=false,
  updated_at=now();

insert into public.episodes
  (id, drama_id, episode_number, title, duration_seconds, is_premium, published_at)
values
  (
    'e2a00000-0000-4000-8000-000000000001',
    'd2a00000-0000-4000-8000-000000000001',
    1,
    'Episode 1',
    596,
    false,
    now()
  ),
  (
    'e2a00000-0000-4000-8000-000000000002',
    'd2a00000-0000-4000-8000-000000000002',
    1,
    'Episode 1',
    888,
    false,
    now()
  )
on conflict (id) do update set
  drama_id=excluded.drama_id,
  episode_number=excluded.episode_number,
  title=excluded.title,
  duration_seconds=excluded.duration_seconds,
  is_premium=false,
  published_at=now();

insert into public.episode_streams (episode_id, video_hls_url)
values
  (
    'e2a00000-0000-4000-8000-000000000001',
    'https://download.blender.org/peach/bigbuckbunny_movies/BigBuckBunny_320x180.mp4'
  ),
  (
    'e2a00000-0000-4000-8000-000000000002',
    'https://download.blender.org/durian/movies/sintel-1024-surround.mp4'
  )
on conflict (episode_id) do update set
  video_hls_url=excluded.video_hls_url;

commit;
