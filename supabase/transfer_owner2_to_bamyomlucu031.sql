-- DRAMAX: transfer Owner 2 access to the newly created account.
-- Review the two UUID/email pairs before running this migration in Supabase SQL Editor.
begin;

do $$
declare
  old_owner_id uuid := '0df82fc8-e455-4118-8290-df381da96df4';
  new_owner_id uuid := '900d88a0-b42e-4d3a-8c2f-99192ed0ec75';
  new_owner_email text := 'bamyomlucu031@gmail.com';
  existing_username_owner uuid;
begin
  -- Never grant access unless the new Auth user exists and matches the expected email.
  if not exists (
    select 1 from auth.users
    where id = new_owner_id
      and lower(email) = lower(new_owner_email)
  ) then
    raise exception 'Target Auth user is missing or email does not match; no changes made.';
  end if;

  -- The username may only be transferred from the previously configured Owner 2 account.
  select id into existing_username_owner
  from public.profiles
  where lower(username) = lower('dilzz_own2')
  limit 1;

  if existing_username_owner is not null and existing_username_owner <> old_owner_id then
    raise exception 'Username dilzz_own2 belongs to an unexpected profile (%); no changes made.', existing_username_owner;
  end if;

  -- Release the username from the old account, without deleting its profile.
  update public.profiles
  set username = 'dilzz_own2_old',
      role = 'member',
      updated_at = now()
  where id = old_owner_id
    and lower(username) = lower('dilzz_own2');

  -- Ensure the new account has a profile and receives the Owner 2 username and access.
  insert into public.profiles (
    id, email, username, role, premium_status, premium_expires_at
  )
  values (
    new_owner_id, new_owner_email, 'dilzz_own2', 'owner', 'active', null
  )
  on conflict (id) do update
  set email = excluded.email,
      username = excluded.username,
      role = 'owner',
      premium_status = 'active',
      premium_expires_at = null,
      updated_at = now();
end $$;

commit;

-- Verify the new Owner 2 profile after the migration.
select id, email, username, role, premium_status, premium_expires_at
from public.profiles
where id = '900d88a0-b42e-4d3a-8c2f-99192ed0ec75';
