-- Rejouer avec les mêmes joueur·euse·s : retour au salon d'attente, équipes gardées (modifiables),
-- pions remis à zéro. Les cadeaux restent chez qui les a en main ; les gels sont levés.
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
  update board_players set frozen_until = 0 where room_id = p_room_id;
  update board_rooms
  set status = 'lobby', positions = '{}', turn = 0, active_team = null, die = null,
      question_id = null, fate_card = null, round = 0, round_ends_at = null,
      merges = '{}'::jsonb, rejected = '{}'
  where id = p_room_id;
end;
$$;

revoke execute on function board_restart_game(uuid) from public, anon;
grant execute on function board_restart_game(uuid) to authenticated;
