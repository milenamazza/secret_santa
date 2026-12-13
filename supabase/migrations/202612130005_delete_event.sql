-- Add creator-only deletion. This migration defines the operation; it deletes no data.
begin;
create function public.santa_delete_event(requested_event uuid, confirmation text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ev public.events;
begin
  perform private.require_verified_account();
  select * into ev from public.events where id=requested_event for update;
  if ev.id is null or ev.owner_id<>auth.uid() then
    raise exception 'Solo il creatore può eliminare questo Secret Santa.';
  end if;
  if confirmation is distinct from ev.title then
    raise exception 'Scrivi il nome esatto del Secret Santa per confermare.';
  end if;
  -- Existing foreign keys cascade only to this event's members, wishes, invites,
  -- exclusions, code and assignments. Auth accounts and other events are retained.
  delete from public.events where id=ev.id;
  return jsonb_build_object('deletedEventId',ev.id);
end;
$$;
revoke all on function public.santa_delete_event(uuid,text) from public, anon;
grant execute on function public.santa_delete_event(uuid,text) to authenticated;
commit;
