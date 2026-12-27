-- DRAMAX: repair PostgREST privileges for the streaming catalog.
-- Run this once in Supabase SQL Editor. Existing rows are preserved.
begin;

grant usage on schema public to anon, authenticated;

-- Public catalog: published rows are exposed by RLS policies only.
grant select on table public.drama to anon, authenticated;
grant insert, update, delete on table public.drama to authenticated;

grant select on table public.episodes to anon, authenticated;
grant insert, update, delete on table public.episodes to authenticated;

-- Private user libraries. RLS restricts every row to its owner.
grant select, insert, update, delete on table public.favorites to authenticated;
grant select, insert, update, delete on table public.watch_history to authenticated;

-- Playback URLs remain protected by the episode_streams RLS policy.
grant select, insert, update, delete on table public.episode_streams to authenticated;

-- Keep profile reads available to signed-in users; profile changes use secure RPCs.
grant select on table public.profiles to authenticated;

commit;

-- Quick privilege check: all five tables should show the expected privileges.
select
  table_name,
  grantee,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('drama','episodes','favorites','watch_history','episode_streams')
  and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;
