-- Tous les jeux : 20 personnes au plus (au lieu de 16). Sur le plateau : 10 équipes au plus,
-- ou 10 personnes en chacun pour soi (au lieu de 8).
-- Limites reprises dans src/data/board.ts (MAX_PLAYERS, MAX_PAWNS).
begin;

-- Jeux seuls : chaque personne est sa propre équipe, donc jusqu'à 20 équipes et scores.
alter table board_rooms drop constraint if exists board_rooms_size;
alter table board_rooms add constraint board_rooms_size check (
  coalesce(array_length(positions, 1), 0) <= 20
  and octet_length(deck::text) <= 10000
  and octet_length(merges::text) <= 50000
  and octet_length(rejected::text) <= 50000
);
alter table board_players drop constraint if exists board_players_team_check;
alter table board_players add constraint board_players_team_check check (team between 1 and 20);
alter table board_rooms drop constraint if exists board_rooms_challenge_result_check;
alter table board_rooms add constraint board_rooms_challenge_result_check
  check (challenge_result between 0 and 20);

-- Esprit commun et Qui de nous ? (inutile sur une base créée avec le schema.sql actuel).
create or replace function join_room(p_room_id uuid, p_name text) returns players
language plpgsql security definer set search_path = public as $$
declare
  new_player players;
begin
  if not is_member(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  -- Verrou : deux inscriptions simultanées ne peuvent pas dépasser la limite.
  perform 1 from rooms where id = p_room_id for update;
  select * into new_player from players where room_id = p_room_id and user_id = auth.uid();
  if found then
    return new_player;
  end if;
  if (select count(*) from players where room_id = p_room_id) >= 20 then
    raise exception 'Cette partie est complète.' using errcode = 'GA001';
  end if;
  update players set claimed_by = null where room_id = p_room_id and claimed_by = auth.uid();
  insert into players (room_id, name, user_id) values (p_room_id, trim(p_name), auth.uid())
  returning * into new_player;
  update rooms set host_player_id = new_player.id where id = p_room_id and host_player_id is null;
  return new_player;
end;
$$;

-- Plateau et jeux seuls.
create or replace function board_join_room(p_room_id uuid, p_name text) returns board_players
language plpgsql security definer set search_path = public as $$
declare
  new_player board_players;
begin
  if not board_is_member(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform 1 from board_rooms where id = p_room_id for update;
  select * into new_player from board_players where room_id = p_room_id and user_id = auth.uid();
  if found then
    return new_player;
  end if;
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'lobby') then
    raise exception 'La partie a déjà commencé.' using errcode = 'GA001';
  end if;
  if (select count(*) from board_players where room_id = p_room_id) >= 20 then
    raise exception 'Cette partie est complète.' using errcode = 'GA001';
  end if;
  insert into board_players (room_id, name, user_id, gift)
  values (
    p_room_id, trim(p_name), auth.uid(),
    (select coalesce(max(gift), 0) + 1 from board_players where room_id = p_room_id)
  )
  returning * into new_player;
  update board_rooms set host_player_id = new_player.id where id = p_room_id and host_player_id is null;
  return new_player;
end;
$$;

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
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;

commit;
