-- Replace anonymous guest access with durable, verified email accounts.
-- Keep the existing transaction and ownership checks behind private wrappers.
alter function public.santa_action(text,jsonb) set schema private;
revoke all on function private.santa_action(text,jsonb) from public, anon, authenticated;
alter function public.santa_snapshot(uuid) set schema private;
revoke all on function private.santa_snapshot(uuid) from public, anon, authenticated;

create function private.require_verified_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from auth.users where id=auth.uid()
      and not coalesce(is_anonymous,false) and email_confirmed_at is not null) then
    raise exception 'Accedi con un’email verificata e una password.';
  end if;
end;
$$;
revoke all on function private.require_verified_account() from public, anon, authenticated;

create function public.santa_action(operation text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  perform private.require_verified_account();
  if operation='redeem_invite' then
    result := private.santa_action(operation,payload);
    update public.participants p set confirmed=true from public.events e
      where p.event_id=e.id and p.user_id=auth.uid() and e.id=(result->>'eventId')::uuid
        and e.status='preparation' and not p.confirmed;
    if found then update public.events set revision=revision+1 where id=(result->>'eventId')::uuid; end if;
    return result;
  end if;
  if operation='remove_exclusion' and coalesce((payload->>'both')::boolean,false) then
    perform private.santa_action(operation,payload);
    return private.santa_action(operation,payload || jsonb_build_object(
      'giverId',payload->>'receiverId','receiverId',payload->>'giverId'));
  end if;
  return private.santa_action(operation,payload);
end;
$$;
create function public.santa_snapshot(requested_event uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_verified_account();
  return private.santa_snapshot(requested_event);
end;
$$;
revoke all on function public.santa_action(text,jsonb), public.santa_snapshot(uuid) from public, anon;
grant execute on function public.santa_action(text,jsonb), public.santa_snapshot(uuid) to authenticated;

create or replace function private.member_json(p public.participants) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',p.id,'eventId',p.event_id,'name',p.name,'nickname',p.nickname,
    'avatar',p.avatar,'confirmed',p.confirmed,'hasAccount',exists(
      select 1 from auth.users u where u.id=p.user_id and not coalesce(u.is_anonymous,false)
        and u.email_confirmed_at is not null));
$$;
