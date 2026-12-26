-- Cadeaux : une équipe qui gagne 3 jeux de suite en déplace, et le tour attend qu'elle l'ait fait
-- (statut « streak »). Le reste (nouvelles cartes, tirage) est dans l'application.
-- À lancer avant la mise en ligne : l'ancienne version continue de fonctionner, la nouvelle en a besoin.
begin;

alter table board_rooms add column streaks int[] not null default '{}';

alter table board_rooms drop constraint board_rooms_status_check;
alter table board_rooms add constraint board_rooms_status_check check (
  status in (
    'lobby', 'rolling', 'landed', 'answering', 'grouping', 'reveal', 'fate', 'streak', 'challenge', 'ended'
  )
);

-- Un paramètre de plus créerait une seconde fonction du même nom.
drop function board_next_turn(uuid, int, int[]);
drop function board_land_on_fate(uuid, int, int[], text);

-- Les équipes choisies peuvent laisser un trou (1 et 3) : elles sont renumérotées 1..n.
-- Jeu seul : chacun pour soi, et la première carte arrive sans lancer de dé (status landed).
create or replace function board_start_game(p_room_id uuid, p_rounds int) returns void
language plpgsql security definer set search_path = public as $$
declare
  room board_rooms;
  total int;
  placed int;
  team_count int;
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into room from board_rooms where id = p_room_id and status = 'lobby';
  if not found then
    return;
  end if;
  select count(*), count(team), count(distinct team)
  into total, placed, team_count
  from board_players where room_id = p_room_id;

  if room.solo then
    if total < 2 then
      raise exception 'Il faut au moins 2 joueur·euse·s.' using errcode = 'GA001';
    end if;
    if room.game = 'board' and total > 10 then
      raise exception 'Chacun pour soi : 10 joueur·euse·s au plus.' using errcode = 'GA001';
    end if;
    if room.game <> 'board' and coalesce(cardinality(room.deck), 0) = 0 then
      raise exception 'Choisissez au moins une carte.' using errcode = 'GA001';
    end if;
    update board_players p set team = ranked.new_team
    from (
      select id, row_number() over (order by created_at)::int as new_team
      from board_players where room_id = p_room_id
    ) ranked
    where p.id = ranked.id;
    team_count := total;
  else
    if placed < total then
      raise exception 'Chaque joueur·euse doit choisir une équipe.' using errcode = 'GA001';
    end if;
    if team_count < 2 then
      raise exception 'Il faut au moins 2 équipes.' using errcode = 'GA001';
    end if;
    if team_count > 10 then
      raise exception 'En équipes : 10 équipes au plus.' using errcode = 'GA001';
    end if;
    update board_players p set team = ranked.new_team
    from (
      select id, dense_rank() over (order by team)::int as new_team
      from board_players where room_id = p_room_id
    ) ranked
    where p.id = ranked.id and p.team <> ranked.new_team;
  end if;

  update board_rooms
  set status = case when game = 'board' then 'rolling' else 'landed' end,
      rounds = p_rounds, positions = array_fill(0, array[team_count]),
      streaks = array_fill(0, array[team_count]),
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;

-- Une valeur par équipe, jamais négative ; null : rien à changer.
create or replace function board_check_moves(p_room_id uuid, p_positions int[], p_streaks int[]) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  team_count int := (select cardinality(positions) from board_rooms where id = p_room_id);
begin
  if cardinality(p_positions) <> team_count or 0 > any (p_positions) then
    raise exception 'Positions invalides.' using errcode = 'GA001';
  end if;
  if cardinality(p_streaks) <> team_count or 0 > any (p_streaks) then
    raise exception 'Séries invalides.' using errcode = 'GA001';
  end if;
end;
$$;

-- Fin du tour, une fois les pions et les cadeaux déplacés. Jeu seul : la carte suivante arrive
-- directement, et la partie s'arrête après la dernière.
create or replace function board_pass_turn(p_room_id uuid) returns void
language sql security definer set search_path = public as $$
  update board_rooms
  set turn = turn + 1,
      active_team = turn % array_length(positions, 1) + 1,
      status = case
        when game = 'board' then
          case when turn >= rounds * array_length(positions, 1) then 'ended' else 'rolling' end
        else
          case when round >= cardinality(deck) then 'ended' else 'landed' end
      end,
      die = null, question_id = null, fate_card = null, round_ends_at = null
  where id = p_room_id;
$$;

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
  set positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'streak', 'ended')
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

-- L'hôte·sse avance les pions ; si celui de l'équipe dont c'est le tour s'arrête sur une case
-- Coup du sort, la carte est choisie par son téléphone (tirage reproductible).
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
  set status = 'fate', fate_card = p_card, positions = p_positions,
      streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and status = 'reveal' and turn = p_expected_turn and game = 'board';
end;
$$;

-- Échange, rotation ou vol de cadeaux en une seule instruction : jamais deux fois le même numéro.
create or replace function board_move_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if cardinality(p_players) <> cardinality(p_gifts) then
    raise exception 'Échange de cadeaux invalide.' using errcode = 'GA001';
  end if;
  update board_players p set gift = g.gift
  from unnest(p_players, p_gifts) as g(id, gift)
  where p.id = g.id and p.room_id = p_room_id;
end;
$$;

create or replace function board_set_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_apply_fate(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform board_move_gifts(p_room_id, p_players, p_gifts);
end;
$$;

-- L'équipe qui a gagné 3 jeux de suite (ou l'hôte·sse à sa place) déplace des cadeaux, ou aucun,
-- et sa série repart de zéro. Une équipe à la fois ; le tour passe après la dernière.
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
  where id = p_room_id and status = 'streak' and turn = p_expected_turn
  for update;
  if not found or p_team is distinct from (
    select min(i) from generate_subscripts(room.streaks, 1) as i where room.streaks[i] >= 3
  ) then
    return;
  end if;
  perform board_move_gifts(p_room_id, p_players, p_gifts);
  room.streaks[p_team] := 0;
  update board_rooms set streaks = room.streaks where id = p_room_id;
  if not 3 <= any (room.streaks) then
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

revoke execute on function
  board_check_moves(uuid, int[], int[]), board_pass_turn(uuid), board_move_gifts(uuid, uuid[], int[])
from public, anon, authenticated;
revoke execute on function
  board_next_turn(uuid, int, int[], int[]), board_land_on_fate(uuid, int, int[], text, int[]),
  board_use_streak(uuid, int, int, uuid[], int[])
from public, anon;
grant execute on function
  board_next_turn(uuid, int, int[], int[]), board_land_on_fate(uuid, int, int[], text, int[]),
  board_use_streak(uuid, int, int, uuid[], int[])
to authenticated;

commit;
