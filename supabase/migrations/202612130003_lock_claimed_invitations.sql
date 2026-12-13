-- Apply after 001 and 002. Keep accepted participant accounts bound permanently.
-- The guard is in the public RPC so it also protects direct REST calls.
begin;

create or replace function public.santa_action(operation text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb; ev public.events; member public.participants;
begin
  perform private.require_verified_account();
  if operation='mint_invite' then
    -- Same lock order as invite redemption: event first, then participant.
    -- Holding the event lock prevents a redemption racing the account check.
    select * into ev from public.events where id=(payload->>'eventId')::uuid for update;
    if ev.id is null or ev.owner_id<>auth.uid() then
      raise exception 'Solo il creatore può gestire gli inviti di questo evento.';
    end if;
    select * into member from public.participants
      where event_id=ev.id and id=(payload->>'memberId')::uuid for update;
    if member.id is null then raise exception 'Partecipante non trovato.'; end if;
    if member.user_id is not null then
      raise exception 'Questo elfo ha già un account. Deve accedere o recuperare la password.';
    end if;
    return private.santa_action(operation,payload);
  end if;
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
revoke all on function public.santa_action(text,jsonb) from public, anon;
grant execute on function public.santa_action(text,jsonb) to authenticated;

commit;
