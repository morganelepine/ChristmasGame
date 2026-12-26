-- Les cadeaux ne peuvent plus être gelés : la carte « Papier collant » n'existe plus.
-- À lancer après la mise en ligne de l'application, dont l'ancienne version appelle encore
-- board_freeze_gift.
begin;

drop function if exists board_freeze_gift(uuid, uuid, int);

-- Comme dans 009, sans la levée des gels.
create or replace function board_restart_game(p_room_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'ended') then
    return;
  end if;
  delete from board_answers where room_id = p_room_id;
  update board_rooms
  set status = 'lobby', positions = '{}', turn = 0, active_team = null, die = null,
      question_id = null, fate_card = null, round = 0, round_ends_at = null,
      merges = '{}'::jsonb, rejected = '{}'
  where id = p_room_id;
end;
$$;

alter table board_players drop column if exists frozen_until;

commit;
