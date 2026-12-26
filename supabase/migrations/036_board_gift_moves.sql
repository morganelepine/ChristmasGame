-- Cadeaux : après un échange, tous les écrans montrent qui a échangé avec qui, et le tour attend
-- « Tour suivant ». Un échange validé par deux téléphones à la fois ne compte qu'une fois.
-- À lancer après 035 et juste avant la mise en ligne : la nouvelle version en a besoin.
begin;

alter table board_rooms add column gift_moves uuid[] not null default '{}';

-- Les pions avancent et le tour passe en une seule opération : un double clic ne compte jamais
-- deux fois les cases gagnées. p_positions, p_streaks : nouvelles valeurs (null pour ne rien
-- changer). Le tour attend si une équipe a gagné 3 jeux de suite (STREAK_TARGET dans
-- src/data/board.ts) : elle déplace d'abord des cadeaux (board_use_streak).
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
  if 3 <= any (new_streaks) then
    update board_rooms set status = 'streak', round_ends_at = null where id = p_room_id;
  else
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

-- Un Coup du sort sort avant la fin du tour : case, carambolage, hotte pleine ou résultat du vote
-- (p_positions null : les pions ont déjà avancé). Le téléphone de l'hôte·sse choisit la carte
-- (src/lib/boardRules.ts, nextFate). La hotte se vide.
create or replace function board_land_on_fate(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_card text, p_streaks int[] default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if char_length(p_card) > 40 then
    raise exception 'Carte invalide.' using errcode = 'GA001';
  end if;
  perform board_check_moves(p_room_id, p_positions, p_streaks);
  update board_rooms
  set status = 'fate', fate_card = p_card, sack = 0, gift_moves = '{}',
      positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and status in ('reveal', 'vote') and turn = p_expected_turn and game = 'board';
  if found then
    -- Effacés maintenant : au vote suivant, aucun écran ne voit d'anciens votes.
    update board_players set vote = null where room_id = p_room_id and vote is not null;
  end if;
end;
$$;

create or replace function board_set_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_apply_fate(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  -- Une seule fois par carte, même si l'hôte·sse et l'équipe valident ensemble. Le résultat
  -- reste affiché jusqu'à board_next_turn.
  update board_rooms set gift_moves = p_players
  where id = p_room_id and status = 'fate' and gift_moves = '{}';
  if found then
    perform board_move_gifts(p_room_id, p_players, p_gifts);
  end if;
end;
$$;

-- L'équipe qui a gagné 3 jeux de suite (ou l'hôte·sse à sa place) déplace des cadeaux, ou aucun,
-- et sa série repart de zéro. Une équipe à la fois. Le résultat reste affiché jusqu'à
-- board_next_turn ; sans échange, le tour continue aussitôt.
create or replace function board_use_streak(
  p_room_id uuid, p_expected_turn int, p_team int, p_players uuid[], p_gifts int[]
) returns void
language plpgsql security definer set search_path = public as $$
declare
  room board_rooms;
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
  if not found or p_team is distinct from (
    select min(i) from generate_subscripts(room.streaks, 1) as i where room.streaks[i] >= 3
  ) then
    return;
  end if;
  perform board_move_gifts(p_room_id, p_players, p_gifts);
  room.streaks[p_team] := 0;
  update board_rooms set streaks = room.streaks, gift_moves = p_players where id = p_room_id;
  if cardinality(p_players) = 0 and not 3 <= any (room.streaks) then
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

commit;
