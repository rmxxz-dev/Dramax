-- DRAMAX: restore authenticated read access to each user's own profile.
-- Row Level Security policies remain responsible for deciding which rows are visible.
-- This does NOT grant direct UPDATE/INSERT/DELETE access.
grant usage on schema public to authenticated;
grant select on table public.profiles to authenticated;
