-- DRAMAX username registration and login support.
-- Run this once in Supabase SQL Editor before using username login.

begin;

alter table public.profiles add column if not exists username text;

-- Give existing accounts a stable username derived from their email and UUID.
update public.profiles p
set username = left(
  coalesce(nullif(regexp_replace(lower(split_part(coalesce(p.email, u.email, ''), '@', 1)), '[^a-z0-9_]', '', 'g'), ''), 'user'),
  18
) || '_' || left(replace(p.id::text, '-', ''), 4)
from auth.users u
where u.id = p.id and (p.username is null or btrim(p.username) = '');

create unique index if not exists profiles_username_lower_unique
on public.profiles (lower(username));

alter table public.profiles
  drop constraint if exists profiles_username_format_check;
alter table public.profiles
  add constraint profiles_username_format_check
  check (username is null or username ~ '^[a-zA-Z0-9_]{3,24}$');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data->>'username', ''));
  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    requested_username := null;
  end if;

  insert into public.profiles(id, email, username, display_name, avatar_url)
  values (
    new.id,
    new.email,
    requested_username,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email,
        username = coalesce(public.profiles.username, excluded.username);

  return new;
end;
$function$;

-- Keep the email copy in profiles synchronized when a user changes their email.
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email, updated_at = now()
    where id = new.id;
  end if;
  return new;
end;
$function$;

drop trigger if exists sync_profile_email_after_auth_update on auth.users;
create trigger sync_profile_email_after_auth_update
after update of email on auth.users
for each row execute function public.sync_profile_email();

commit;
