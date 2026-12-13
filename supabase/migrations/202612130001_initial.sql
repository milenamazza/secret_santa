-- Casa degli Elfi. All family data is private. Access is through checked RPCs.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  title text not null check (char_length(title) between 3 and 100),
  year integer not null check (year between 2020 and 2100),
  budget integer not null check (budget between 1 and 5000),
  exchange_at timestamptz not null,
  location text not null default '' check (char_length(location) <= 150),
  note text not null default '' check (char_length(note) <= 2000),
  status text not null default 'preparation' check (status in ('preparation','drawn','closed')),
  revision integer not null default 0,
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 2 and 60),
  nickname text not null default '' check (char_length(nickname) <= 80),
  avatar integer not null default 0 check (avatar between 0 and 7),
  confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  unique(event_id, user_id), unique(event_id, id)
);
create index participants_user_idx on public.participants(user_id);
create table public.wishlists (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  likes text not null default '' check (char_length(likes) <= 1500),
  avoid text not null default '' check (char_length(avoid) <= 1500),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 10)
);
create table private.invitations (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.exclusions (
  event_id uuid not null references public.events(id) on delete cascade,
  giver_id uuid not null, receiver_id uuid not null,
  primary key(event_id, giver_id, receiver_id),
  foreign key(event_id, giver_id) references public.participants(event_id,id) on delete cascade,
  foreign key(event_id, receiver_id) references public.participants(event_id,id) on delete cascade,
  check(giver_id <> receiver_id)
);
create table private.assignments (
  event_id uuid not null references public.events(id) on delete cascade,
  giver_id uuid not null, receiver_id uuid not null,
  primary key(event_id,giver_id), unique(event_id,receiver_id),
  foreign key(event_id,giver_id) references public.participants(event_id,id) on delete cascade,
  foreign key(event_id,receiver_id) references public.participants(event_id,id) on delete cascade,
  check(giver_id <> receiver_id)
);

alter table public.events enable row level security;
alter table public.participants enable row level security;
alter table public.wishlists enable row level security;
alter table public.exclusions enable row level security;
alter table private.invitations enable row level security;
alter table private.assignments enable row level security;
-- No direct table policies: clients may only invoke the narrowly scoped RPCs below.
revoke all on public.events, public.participants, public.wishlists, public.exclusions from public, anon, authenticated;
revoke all on private.invitations, private.assignments from public, anon, authenticated;

create function private.event_json(e public.events) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',e.id,'title',e.title,'year',e.year,'budget',e.budget,
    'date',e.exchange_at,'location',e.location,'note',e.note,'status',e.status,'drawnAt',e.drawn_at);
$$;
create function private.member_json(p public.participants) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id',p.id,'eventId',p.event_id,'name',p.name,'nickname',p.nickname,
    'avatar',p.avatar,'confirmed',p.confirmed);
$$;
create function private.wishlist_json(member_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((select jsonb_build_object('likes',w.likes,'avoid',w.avoid,'items',w.items)
    from public.wishlists w where w.participant_id = member_id),
    '{"likes":"","avoid":"","items":[]}'::jsonb);
$$;

create function public.santa_snapshot(requested_event uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := auth.uid(); ev public.events; me public.participants; recipient public.participants;
  accessible jsonb; roster jsonb; rules jsonb := '[]'::jsonb; organizer boolean;
begin
  if u is null then raise exception 'Accedi prima di aprire il villaggio.'; end if;
  select coalesce(jsonb_agg(private.event_json(e) order by e.year desc,e.created_at desc),'[]'::jsonb)
    into accessible from public.events e
    where e.owner_id=u or exists(select 1 from public.participants p where p.event_id=e.id and p.user_id=u);
  select e.* into ev from public.events e
    where (requested_event is null or e.id=requested_event)
      and (e.owner_id=u or exists(select 1 from public.participants p where p.event_id=e.id and p.user_id=u))
    order by e.year desc,e.created_at desc limit 1;
  if ev.id is null then
    if requested_event is not null then raise exception 'Evento non disponibile per questo account.'; end if;
    return jsonb_build_object('events',accessible,'event',null,'members','[]'::jsonb,'me',null,
      'wishlist',private.wishlist_json(null),'recipient',null,'recipientWishlist',null,'isOrganizer',false,'exclusions','[]'::jsonb);
  end if;
  organizer := ev.owner_id=u;
  select * into me from public.participants p where p.event_id=ev.id and p.user_id=u;
  select coalesce(jsonb_agg(private.member_json(p) order by p.created_at,p.id),'[]'::jsonb)
    into roster from public.participants p where p.event_id=ev.id;
  select p.* into recipient from private.assignments a join public.participants p on p.id=a.receiver_id
    where a.event_id=ev.id and a.giver_id=me.id;
  if organizer then
    select coalesce(jsonb_agg(jsonb_build_object('giverId',x.giver_id,'receiverId',x.receiver_id)),'[]'::jsonb)
      into rules from public.exclusions x where x.event_id=ev.id;
  end if;
  return jsonb_build_object('events',accessible,'event',private.event_json(ev),'members',roster,
    'me',case when me.id is null then null else private.member_json(me) end,
    'wishlist',private.wishlist_json(me.id),
    'recipient',case when recipient.id is null then null else private.member_json(recipient) end,
    'recipientWishlist',case when recipient.id is null then null else private.wishlist_json(recipient.id) end,
    'isOrganizer',organizer,'exclusions',rules);
end;
$$;

create function public.santa_action(operation text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid(); ev public.events; member public.participants; inv private.invitations;
  eid uuid; mid uuid; giver uuid; receiver uuid; item jsonb; clean_items jsonb := '[]'::jsonb;
  w jsonb; nm text; rules jsonb; roster jsonb;
begin
  if u is null then raise exception 'Devi accedere prima di continuare.'; end if;
  if operation='create_event' then
    if not exists(select 1 from auth.users where id=u and not coalesce(is_anonymous,false) and email_confirmed_at is not null) then
      raise exception 'Per creare un evento entra con un’email verificata.';
    end if;
    insert into public.events(owner_id,title,year,budget,exchange_at,location,note)
      values(u,btrim(payload->>'title'),(payload->>'year')::integer,(payload->>'budget')::integer,
        (payload->>'date')::timestamptz,coalesce(payload->>'location',''),coalesce(payload->>'note','')) returning * into ev;
    if coalesce((payload->>'join')::boolean,false) then
      insert into public.participants(event_id,user_id,name,confirmed)
        values(ev.id,u,btrim(payload->>'name'),true);
    end if;
    return jsonb_build_object('eventId',ev.id);
  end if;

  if operation='redeem_invite' then
    select p.event_id into eid from private.invitations i join public.participants p on p.id=i.participant_id
      where i.token_hash=payload->>'tokenHash';
    if eid is null then raise exception 'Invito non valido o sostituito. Chiedi un nuovo link all’organizzatore.'; end if;
    select * into ev from public.events where id=eid for update;
    select * into inv from private.invitations where token_hash=payload->>'tokenHash' for update;
    if inv.id is null or inv.used_at is not null or inv.expires_at <= now() then
      raise exception 'Invito scaduto o già utilizzato. Torna dal browser usato per accettarlo oppure richiedi un nuovo invito.';
    end if;
    if exists(select 1 from public.participants where event_id=eid and user_id=u and id<>inv.participant_id) then
      raise exception 'Questo account è già associato a un altro partecipante dell’evento.';
    end if;
    update public.participants set user_id=u where id=inv.participant_id and user_id is null;
    if not found then raise exception 'Questo invito non è più disponibile.'; end if;
    update private.invitations set used_at=now() where id=inv.id;
    return jsonb_build_object('eventId',eid);
  end if;

  eid := (payload->>'eventId')::uuid;
  select * into ev from public.events where id=eid for update;
  if ev.id is null then raise exception 'Evento non disponibile.'; end if;
  if operation in ('update_event','add_member','remove_member','mint_invite','add_exclusion','remove_exclusion','draw_input','close_event') then
    if ev.owner_id<>u then raise exception 'Solo l’organizzatore può effettuare questa operazione.'; end if;
  elsif operation in ('update_profile','confirm','save_wishlist') then
    select * into member from public.participants where event_id=eid and user_id=u;
    if member.id is null then raise exception 'Non sei un partecipante di questo evento.'; end if;
  else raise exception 'Operazione non supportata.';
  end if;
  if operation in ('add_member','remove_member','confirm','add_exclusion','remove_exclusion','draw_input') and ev.status<>'preparation' then
    raise exception 'L’estrazione è già stata effettuata: partecipanti e regole sono bloccati.';
  end if;

  case operation
  when 'update_event' then
    update public.events set title=btrim(payload->>'title'),budget=(payload->>'budget')::integer,
      exchange_at=(payload->>'date')::timestamptz,location=coalesce(payload->>'location',''),note=coalesce(payload->>'note','') where id=eid;
  when 'add_member' then
    if (select count(*) from public.participants where event_id=eid)>=80 then raise exception 'Limite di 80 partecipanti raggiunto.'; end if;
    insert into public.participants(event_id,name,user_id,confirmed,avatar)
      values(eid,btrim(payload->>'name'),case when coalesce((payload->>'self')::boolean,false) then u else null end,
        coalesce((payload->>'self')::boolean,false),(select count(*)::integer % 8 from public.participants where event_id=eid));
  when 'remove_member' then
    delete from public.participants where event_id=eid and id=(payload->>'memberId')::uuid;
    if not found then raise exception 'Partecipante non trovato.'; end if;
  when 'update_profile' then
    update public.participants set name=btrim(payload->>'name'),nickname=btrim(coalesce(payload->>'nickname','')),
      avatar=(payload->>'avatar')::integer where id=member.id;
  when 'confirm' then
    update public.participants set confirmed=(payload->>'confirmed')::boolean where id=member.id;
  when 'save_wishlist' then
    w := payload->'wishlist';
    if w is null or jsonb_typeof(w)<>'object' or jsonb_typeof(w->'items') is distinct from 'array' then raise exception 'Wishlist non valida.'; end if;
    if jsonb_array_length(w->'items')>10 then raise exception 'Puoi aggiungere al massimo 10 desideri.'; end if;
    for item in select value from jsonb_array_elements(w->'items') loop
      if jsonb_typeof(item)<>'object' or char_length(btrim(coalesce(item->>'title',''))) not between 1 and 150
        or char_length(coalesce(item->>'url',''))>1000
        or (coalesce(item->>'url','')<>'' and (item->>'url') !~* '^https?://[^[:space:]]+$') then
        raise exception 'Controlla il titolo e il link di ogni desiderio.';
      end if;
      clean_items := clean_items || jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'title',btrim(item->>'title'),'url',coalesce(item->>'url','')));
    end loop;
    insert into public.wishlists(participant_id,likes,avoid,items)
      values(member.id,coalesce(w->>'likes',''),coalesce(w->>'avoid',''),clean_items)
      on conflict(participant_id) do update set likes=excluded.likes,avoid=excluded.avoid,items=excluded.items;
  when 'mint_invite' then
    mid := (payload->>'memberId')::uuid;
    select * into member from public.participants where event_id=eid and id=mid;
    if member.id is null then raise exception 'Partecipante non trovato.'; end if;
    if member.user_id=u then raise exception 'Sei già autenticato come questo partecipante.'; end if;
    delete from private.invitations where participant_id=mid;
    update public.participants set user_id=null where id=mid;
    insert into private.invitations(participant_id,token_hash,expires_at) values(mid,payload->>'tokenHash',now()+interval '7 days');
  when 'add_exclusion' then
    giver := (payload->>'giverId')::uuid; receiver := (payload->>'receiverId')::uuid;
    if giver=receiver then raise exception 'Nessuno può già estrarre se stesso.'; end if;
    insert into public.exclusions(event_id,giver_id,receiver_id) values(eid,giver,receiver) on conflict do nothing;
    if coalesce((payload->>'both')::boolean,false) then
      insert into public.exclusions(event_id,giver_id,receiver_id) values(eid,receiver,giver) on conflict do nothing;
    end if;
  when 'remove_exclusion' then
    delete from public.exclusions where event_id=eid and giver_id=(payload->>'giverId')::uuid and receiver_id=(payload->>'receiverId')::uuid;
  when 'draw_input' then
    select coalesce(jsonb_agg(jsonb_build_object('id',p.id)),'[]'::jsonb) into roster
      from public.participants p where p.event_id=eid and p.confirmed;
    select coalesce(jsonb_agg(jsonb_build_object('giverId',x.giver_id,'receiverId',x.receiver_id)),'[]'::jsonb)
      into rules from public.exclusions x where x.event_id=eid;
    return jsonb_build_object('members',roster,'exclusions',rules,'revision',ev.revision);
  when 'close_event' then
    if ev.status<>'drawn' then raise exception 'Puoi concludere solo un evento già estratto.'; end if;
    update public.events set status='closed' where id=eid;
  else raise exception 'Operazione non supportata.';
  end case;
  update public.events set revision=revision+1 where id=eid;
  return jsonb_build_object('eventId',eid);
end;
$$;

-- Only the trusted Edge Function can submit the result of the server-side draw.
create function public.santa_commit_draw(requested_event uuid, actor uuid, expected_revision integer, pairs jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ev public.events; member_count integer; pair_count integer;
begin
  select * into ev from public.events where id=requested_event for update;
  if ev.id is null or ev.owner_id<>actor then raise exception 'Operazione non autorizzata.'; end if;
  if ev.status<>'preparation' then raise exception 'L’estrazione è già stata effettuata.'; end if;
  if ev.revision<>expected_revision then raise exception 'L’evento è cambiato durante l’estrazione. Controlla i partecipanti e riprova.'; end if;
  select count(*) into member_count from public.participants where event_id=ev.id and confirmed;
  if member_count<3 then raise exception 'Servono almeno 3 partecipanti confermati.'; end if;
  if jsonb_typeof(pairs) is distinct from 'array' then raise exception 'Abbinamenti non validi.'; end if;
  pair_count:=jsonb_array_length(pairs);
  if pair_count<>member_count then raise exception 'Abbinamenti incompleti.'; end if;
  if exists (
    select 1 from jsonb_to_recordset(pairs) as a("giverId" uuid,"receiverId" uuid)
    left join public.participants g on g.id=a."giverId" and g.event_id=ev.id and g.confirmed
    left join public.participants r on r.id=a."receiverId" and r.event_id=ev.id and r.confirmed
    where g.id is null or r.id is null or g.id=r.id or exists(
      select 1 from public.exclusions x where x.event_id=ev.id and x.giver_id=g.id and x.receiver_id=r.id)
  ) then raise exception 'Gli abbinamenti non rispettano i partecipanti o le esclusioni.'; end if;
  insert into private.assignments(event_id,giver_id,receiver_id)
    select ev.id,a."giverId",a."receiverId" from jsonb_to_recordset(pairs) as a("giverId" uuid,"receiverId" uuid);
  -- Unique constraints guarantee one giver and one receiver each. All writes are atomic.
  update public.events set status='drawn',drawn_at=now(),revision=revision+1 where id=ev.id;
  return jsonb_build_object('eventId',ev.id);
end;
$$;

revoke all on function private.event_json(public.events), private.member_json(public.participants), private.wishlist_json(uuid) from public, anon, authenticated;
revoke all on function public.santa_snapshot(uuid), public.santa_action(text,jsonb) from public, anon;
grant execute on function public.santa_snapshot(uuid), public.santa_action(text,jsonb) to authenticated;
revoke all on function public.santa_commit_draw(uuid,uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.santa_commit_draw(uuid,uuid,integer,jsonb) to service_role;
