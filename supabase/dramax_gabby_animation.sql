-- DRAMAX: seed katalog animasi klasik Gabby (1940–1941).
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Video diputar melalui embed Internet Archive; ketersediaan mengikuti penyedia.

do $$
declare
  v_drama_id uuid;
begin
  select id into v_drama_id from public.drama
  where title = 'Gabby — Animasi Klasik' order by created_at limit 1;

  if v_drama_id is null then
    insert into public.drama
      (title, synopsis, country, genre, poster_url, banner_url, status, is_premium)
    values
      ('Gabby — Animasi Klasik',
       'Kumpulan delapan kartun pendek klasik Gabby dari era Fleischer Studios (1940–1941). Setiap episode berdurasi sekitar 6–8 menit. Konten arsip klasik; ketersediaan pemutaran bergantung pada Internet Archive.',
       'Amerika Serikat', array['Animasi','Klasik','Komedi','Keluarga'],
       null, null, 'published', false)
    returning id into v_drama_id;
  else
    update public.drama
    set synopsis = 'Kumpulan delapan kartun pendek klasik Gabby dari era Fleischer Studios (1940–1941). Setiap episode berdurasi sekitar 6–8 menit.',
        country = 'Amerika Serikat',
        genre = array['Animasi','Klasik','Komedi','Keluarga'],
        status = 'published', is_premium = false
    where id = v_drama_id;
  end if;

  insert into public.episodes
    (drama_id, episode_number, title, duration_seconds, is_premium, published_at)
  values
    (v_drama_id,1,'King for a Day',422,false,now()),
    (v_drama_id,2,'The Constable',421,false,now()),
    (v_drama_id,3,'All''s Well',393,false,now()),
    (v_drama_id,4,'Two for the Zoo',394,false,now()),
    (v_drama_id,5,'Swing Cleaning',404,false,now()),
    (v_drama_id,6,'Fire Cheese',401,false,now()),
    (v_drama_id,7,'Gabby Goes Fishing',442,false,now()),
    (v_drama_id,8,'It''s a Hap-Hap-Happy Day',431,false,now())
  on conflict (drama_id, episode_number) do update
    set title=excluded.title, duration_seconds=excluded.duration_seconds,
        is_premium=false, published_at=coalesce(public.episodes.published_at, now());

  insert into public.episode_streams (episode_id, video_hls_url)
  select e.id, v.url
  from public.episodes e
  join (values
    (1,'https://archive.org/embed/fleischer-gabby?file=King%20for%20a%20Day%20%281940%29.mp4'),
    (2,'https://archive.org/embed/fleischer-gabby?file=The%20Constable%20%281940%29.mp4'),
    (3,'https://archive.org/embed/gabby_alls_well'),
    (4,'https://archive.org/embed/fleischer-gabby?file=Two%20for%20the%20Zoo%20%281941%29.mp4'),
    (5,'https://archive.org/embed/Swing_Cleaning'),
    (6,'https://archive.org/embed/Gabby_Fire_Cheese_1941'),
    (7,'https://archive.org/embed/Gabby_Goes_Fishing_1941'),
    (8,'https://archive.org/embed/fleischer-gabby?file=It%27s%20a%20Hap-Hap-Happy%20Day%20%281941%29.mp4')
  ) as v(episode_number,url) on v.episode_number=e.episode_number
  where e.drama_id=v_drama_id
  on conflict (episode_id) do update set video_hls_url=excluded.video_hls_url;
end $$;
