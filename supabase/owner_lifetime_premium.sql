-- DRAMAX: Owner Premium access is permanent and never requires payment.
begin;

-- Grant permanent Premium status to every existing Owner account.
update public.profiles
set premium_status = 'active',
    premium_expires_at = null,
    updated_at = now()
where role = 'owner';

-- Keep Owner status active forever; only normal paid memberships can expire.
create or replace function public.sync_my_premium_expiry()
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare resulting_status text;
begin
  if auth.uid() is null then
    raise exception 'Silakan login terlebih dahulu.';
  end if;

  update public.profiles
  set premium_status = 'active',
      premium_expires_at = null,
      updated_at = now()
  where id = auth.uid()
    and role = 'owner';

  update public.profiles
  set premium_status = 'expired',
      updated_at = now()
  where id = auth.uid()
    and role <> 'owner'
    and premium_status = 'active'
    and premium_expires_at is not null
    and premium_expires_at <= now();

  select premium_status into resulting_status
  from public.profiles
  where id = auth.uid();

  return coalesce(resulting_status, 'free');
end;
$function$;
revoke all on function public.sync_my_premium_expiry() from public;
grant execute on function public.sync_my_premium_expiry() to authenticated;

-- Owner accounts bypass expiry checks; all other accounts still need active Premium.
create or replace function public.has_active_premium(target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select case
    when target_user_id = auth.uid() then exists (
      select 1 from public.profiles p
      where p.id = target_user_id
        and (
          p.role = 'owner'
          or (
            p.premium_status = 'active'
            and (p.premium_expires_at is null or p.premium_expires_at > now())
          )
        )
    )
    when public.is_platform_owner() then exists (
      select 1 from public.profiles p
      where p.id = target_user_id
        and (
          p.role = 'owner'
          or (
            p.premium_status = 'active'
            and (p.premium_expires_at is null or p.premium_expires_at > now())
          )
        )
    )
    else false
  end;
$function$;
revoke all on function public.has_active_premium(uuid) from public;
grant execute on function public.has_active_premium(uuid) to anon, authenticated;

commit;
