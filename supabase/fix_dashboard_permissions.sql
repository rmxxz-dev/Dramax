-- DRAMAX dashboard repair: profiles email + Premium table privileges.
-- Safe to run in Supabase SQL Editor. Existing rows and transactions are preserved.
begin;

-- The dashboard displays account email. Keep it as a mirrored, non-auth source field;
-- authentication remains managed by Supabase Auth.
alter table public.profiles add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id
  and p.email is distinct from u.email;

-- Keep email populated for accounts registered after this repair.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

-- SQL grants permit requests to reach the tables; RLS policies below still
-- decide which rows each role may read or change.
grant usage on schema public to anon, authenticated;

grant select on table public.profiles to authenticated;

grant select on table public.premium_settings to anon, authenticated;
grant update on table public.premium_settings to authenticated;

grant select on table public.premium_packages to anon, authenticated;
grant insert, update, delete on table public.premium_packages to authenticated;

grant select on table public.premium_orders to authenticated;

-- Recreate policies idempotently, retaining owner-only management.
drop policy if exists "premium settings read" on public.premium_settings;
create policy "premium settings read"
  on public.premium_settings for select to anon, authenticated
  using (true);

drop policy if exists "premium settings owner manage" on public.premium_settings;
create policy "premium settings owner manage"
  on public.premium_settings for all to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

drop policy if exists "premium packages read" on public.premium_packages;
create policy "premium packages read"
  on public.premium_packages for select to anon, authenticated
  using (is_active or public.is_platform_owner());

drop policy if exists "premium packages owner manage" on public.premium_packages;
create policy "premium packages owner manage"
  on public.premium_packages for all to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

drop policy if exists "premium orders read own or owner" on public.premium_orders;
create policy "premium orders read own or owner"
  on public.premium_orders for select to authenticated
  using (user_id = auth.uid() or public.is_platform_owner());

commit;

-- Verification: should return the two registered accounts and their roles.
select u.email, p.role, p.email as profile_email
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) in (
  lower('ramarofi86@gmail.com'),
  lower('skibiditoilee673@gmail.com')
)
order by u.email;
