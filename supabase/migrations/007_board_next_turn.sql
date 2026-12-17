-- Les pions avancent et le tour passe en une seule opération : un double clic de l'hôte·sse
-- ne compte jamais deux fois les cases gagnées.
begin;

drop function board_next_turn(uuid, int);

-- p_positions : nouvelles positions des pions (null pour ne rien changer).
create function board_next_turn(p_room_id uuid, p_expected_turn int, p_positions int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if p_positions is not null and (
    cardinality(p_positions) <> (select cardinality(positions) from board_rooms where id = p_room_id)
    or exists (select 1 from unnest(p_positions) as position where position < 0)
  ) then
    raise exception 'Positions invalides.' using errcode = 'GA001';
  end if;
  update board_rooms
  set positions = coalesce(p_positions, positions),
      turn = turn + 1,
      active_team = turn % array_length(positions, 1) + 1,
      status = case when turn >= rounds * array_length(positions, 1) then 'ended' else 'rolling' end,
      die = null, question_id = null, fate_card = null, round_ends_at = null
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'ended');
end;
$$;

revoke execute on function board_next_turn(uuid, int, int[]) from public, anon;
grant execute on function board_next_turn(uuid, int, int[]) to authenticated;

-- Les pions ne bougent plus qu'à travers board_roll et board_next_turn.
revoke update (positions) on board_rooms from authenticated;

commit;
