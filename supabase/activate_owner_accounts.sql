-- DRAMAX: promote the two trusted platform owners.
-- Run in Supabase SQL Editor after BOTH accounts have registered.
-- This uses auth.users email records; it does not expose a public role-escalation endpoint.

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
    raise exception 'Akun Owner utama belum terdaftar di Supabase Auth. Daftarkan/login dahulu dengan email yang ditentukan.';
  end if;

  insert into public.profiles (id, email, role)
  select u.id, u.email, 'owner'
  from auth.users u
  where lower(u.email) in (lower(owner_email), lower(second_owner_email))
  on conflict (id) do update
    set email = excluded.email,
        role = 'owner',
        updated_at = now();

  raise notice 'Akun Owner utama sudah dipromosikan. Akun Owner kedua juga dipromosikan jika sudah terdaftar.';
end $$;

-- Verify the result:
select u.email, p.role
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) in (
  lower('ramarofi86@gmail.com'),
  lower('skibiditoilee673@gmail.com')
)
order by u.email;
