-- DRAMAX: promote the two trusted platform owners.
-- Run in Supabase SQL Editor after the accounts have registered.
-- Match email in auth.users, but write only id and role to profiles.
-- The profiles table does not need an email column.

do $$
declare
  owner_email text := 'ramarofi86@gmail.com';
  second_owner_email text := 'skibiditoilee673@gmail.com';
  owner_found boolean;
begin
  select exists (
    select 1 from auth.users
    where lower(email) = lower(owner_email)
  ) into owner_found;

  if not owner_found then
    raise exception 'Akun Owner utama belum terdaftar di Supabase Auth. Daftarkan/login dahulu dengan email utama.';
  end if;

  insert into public.profiles (id, role)
  select u.id, 'owner'
  from auth.users u
  where lower(u.email) in (lower(owner_email), lower(second_owner_email))
  on conflict (id) do update
    set role = 'owner',
        updated_at = now();

  raise notice 'Promosi Owner selesai untuk akun yang sudah terdaftar.';
end $$;

-- Verifikasi: akun yang sudah terdaftar akan tampil dengan role owner.
select u.email, p.role
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) in (
  lower('ramarofi86@gmail.com'),
  lower('skibiditoilee673@gmail.com')
)
order by u.email;
