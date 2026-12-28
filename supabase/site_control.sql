-- DRAMAX global website on/off switch
create table if not exists public.site_control (
  id integer primary key check (id = 1),
  is_online boolean not null default true,
  reason text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

insert into public.site_control (id, is_online, reason)
values (1, true, '')
on conflict (id) do nothing;

alter table public.site_control enable row level security;
grant select on public.site_control to anon, authenticated;
grant update on public.site_control to authenticated;

create or replace function public.can_manage_site_control()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'owner', 'developer')
  );
$$;

revoke all on function public.can_manage_site_control() from public;
grant execute on function public.can_manage_site_control() to authenticated;

drop policy if exists "Anyone can read site availability" on public.site_control;
create policy "Anyone can read site availability"
on public.site_control for select using (true);

drop policy if exists "Admins and owners can update site availability" on public.site_control;
create policy "Admins and owners can update site availability"
on public.site_control for update to authenticated
using (public.can_manage_site_control())
with check (public.can_manage_site_control());
