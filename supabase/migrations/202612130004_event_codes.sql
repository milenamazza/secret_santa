-- Shared event codes. Existing accounts, participants, wishes and draws are retained.
-- Includes the claimed-account invitation guard from migration 003.
-- Requires migrations 001 and 002; works whether 003 was already applied or not.
begin;

create table private.event_codes (
  event_id uuid primary key references public.events(id) on delete cascade,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,20))
    check (code ~ '^[0-9A-F]{20}$')
);
create table private.join_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  attempts integer not null default 1
);
alter table private.event_codes enable row level security;
alter table private.join_attempts enable row level security;
revoke all on private.event_codes, private.join_attempts from public, anon, authenticated;

insert into private.event_codes(event_id) select id from public.events;

create function private.join_event(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ev public.events; member public.participants; attempt_count integer;
  normalized text := upper(regexp_replace(coalesce(payload->>'code',''),'[-[:space:]]','','g'));
  nm text := btrim(coalesce(payload->>'name',''));
begin
  perform private.require_verified_account();
  -- Return errors as data, so failed attempts are committed rather than rolled back.
  insert into private.join_attempts(user_id) values (auth.uid())
    on conflict(user_id) do update set
      attempts=case when private.join_attempts.started_at <= now()-interval '15 minutes'
        then 1 else least(private.join_attempts.attempts+1,1000) end,
      started_at=case when private.join_attempts.started_at <= now()-interval '15 minutes'
        then now() else private.join_attempts.started_at end
    returning attempts into attempt_count;
  if attempt_count>20 then return jsonb_build_object('error','Troppi tentativi. Riprova tra 15 minuti.'); end if;
  if normalized !~ '^[0-9A-F]{20}$' then
    return jsonb_build_object('error','Codice non valido o iscrizioni chiuse.');
  end if;
  -- Lock before checking the current code: rotation and drawing use this same lock.
  select e.* into ev from public.events e join private.event_codes c on c.event_id=e.id
    where c.code=normalized for update of e;
  if ev.id is null or not exists(select 1 from private.event_codes c where c.event_id=ev.id and c.code=normalized) then
    return jsonb_build_object('error','Codice non valido o iscrizioni chiuse.');
  end if;
  select * into member from public.participants where event_id=ev.id and user_id=auth.uid();
  if member.id is not null then return jsonb_build_object('eventId',ev.id); end if;
  if ev.status<>'preparation' then return jsonb_build_object('error','Codice non valido o iscrizioni chiuse.'); end if;
  if char_length(nm) not between 2 and 60 then
    return jsonb_build_object('error','Inserisci un nome tra 2 e 60 caratteri.');
  end if;
  if exists(select 1 from public.participants where event_id=ev.id and lower(btrim(name))=lower(nm)) then
    return jsonb_build_object('error','Questo nome è già nel gruppo. Usa anche il cognome oppure chiedi al creatore di rimuovere il posto non ancora collegato.');
  end if;
  if (select count(*) from public.participants where event_id=ev.id)>=80 then
    return jsonb_build_object('error','Il gruppo ha raggiunto il limite di 80 elfi.');
  end if;
  insert into public.participants(event_id,user_id,name,confirmed,avatar)
    values(ev.id,auth.uid(),nm,true,(select count(*)::integer % 8 from public.participants where event_id=ev.id));
  update public.events set revision=revision+1 where id=ev.id;
  return jsonb_build_object('eventId',ev.id);
end;
$$;
revoke all on function private.join_event(jsonb) from public, anon, authenticated;

create or replace function public.santa_action(operation text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb; ev public.events; member public.participants;
begin
  perform private.require_verified_account();
  if operation='create_event' then
    result := private.santa_action(operation,payload);
    insert into private.event_codes(event_id) values ((result->>'eventId')::uuid);
    return result;
  end if;
  if operation='rotate_code' then
    select * into ev from public.events where id=(payload->>'eventId')::uuid for update;
    if ev.id is null or ev.owner_id<>auth.uid() then raise exception 'Solo il creatore può cambiare il codice.'; end if;
    if ev.status<>'preparation' then raise exception 'Le iscrizioni sono chiuse.'; end if;
    insert into private.event_codes(event_id) values (ev.id)
      on conflict(event_id) do update set code=upper(substr(replace(gen_random_uuid()::text,'-',''),1,20));
    return jsonb_build_object('eventId',ev.id);
  end if;
  if operation='join_event' then
    return private.join_event(payload);
  end if;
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


create or replace function public.santa_snapshot(requested_event uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb; eid uuid;
begin
  perform private.require_verified_account();
  result := private.santa_snapshot(requested_event);
  eid := (result->'event'->>'id')::uuid;
  if exists(select 1 from public.events where id=eid and owner_id=auth.uid()) then
    result := result || jsonb_build_object('inviteCode',(select code from private.event_codes where event_id=eid));
  end if;
  return result;
end;
$$;
revoke all on function public.santa_snapshot(uuid) from public, anon;
grant execute on function public.santa_snapshot(uuid) to authenticated;
commit;
