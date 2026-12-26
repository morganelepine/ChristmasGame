-- Cadeaux : à partir de 4 pions, il faut gagner 4 jeux de suite, et non plus 3, pour en déplacer.
-- À lancer après 036, en même temps que la mise en ligne.
begin;

-- Jeux à gagner de suite pour déplacer des cadeaux : un de plus à partir de 4 pions, qui peuvent
-- tous y arriver (streakTarget dans src/data/board.ts).
create or replace function board_streak_target(p_teams int) returns int
language sql immutable set search_path = public as $$
  select case when p_teams >= 4 then 4 else 3 end;
$$;

-- Les pions avancent et le tour passe en une seule opération : un double clic ne compte jamais
-- deux fois les cases gagnées. p_positions, p_streaks : nouvelles valeurs (null pour ne rien
-- changer). Le tour attend si une équipe a gagné assez de jeux de suite
-- (board_streak_target) : elle déplace d'abord des cadeaux (board_use_streak).
create or replace function board_next_turn(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_streaks int[] default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  is_host boolean := board_can_control(p_room_id);
  new_streaks int[];
begin
  if not (is_host or board_can_apply_fate(p_room_id)) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform board_check_moves(p_room_id, p_positions, p_streaks);
  update board_rooms
  set positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks),
      sack = case when status = 'reveal' then sack + 1 else sack end, gift_moves = '{}'
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'vote', 'ended')
    -- Série à jouer : le tour ne passe pas avant ; série jouée : le résultat a été vu.
    and (status <> 'streak' or gift_moves <> '{}')
    and (is_host or status = 'fate')
  returning streaks into new_streaks;
  if not found then
    return;
  end if;
  if board_streak_target(cardinality(new_streaks)) <= any (new_streaks) then
    update board_rooms set status = 'streak', round_ends_at = null where id = p_room_id;
  else
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

-- L'équipe qui a gagné assez de jeux de suite (ou l'hôte·sse à sa place) déplace des cadeaux, ou aucun,
-- et sa série repart de zéro. Une équipe à la fois. Le résultat reste affiché jusqu'à
-- board_next_turn ; sans échange, le tour continue aussitôt.
create or replace function board_use_streak(
  p_room_id uuid, p_expected_turn int, p_team int, p_players uuid[], p_gifts int[]
) returns void
language plpgsql security definer set search_path = public as $$
declare
  room board_rooms;
  target int;
begin
  if not (board_can_control(p_room_id) or exists (
    select 1 from board_players
    where room_id = p_room_id and user_id = auth.uid() and team = p_team
  )) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  -- Verrou : deux téléphones de l'équipe ne jouent pas la même série deux fois.
  select * into room from board_rooms
  where id = p_room_id and status = 'streak' and turn = p_expected_turn and gift_moves = '{}'
  for update;
  if not found then
    return;
  end if;
  target := board_streak_target(cardinality(room.streaks));
  if p_team is distinct from (
    select min(i) from generate_subscripts(room.streaks, 1) as i where room.streaks[i] >= target
  ) then
    return;
  end if;
  perform board_move_gifts(p_room_id, p_players, p_gifts);
  room.streaks[p_team] := 0;
  update board_rooms set streaks = room.streaks, gift_moves = p_players where id = p_room_id;
  if cardinality(p_players) = 0 and not target <= any (room.streaks) then
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

revoke execute on function board_streak_target(int) from public, anon, authenticated;

commit;
