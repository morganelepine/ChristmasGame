-- Culture G, Mime, Cite 5 et Imposteur se jouent aussi seuls, sans plateau : chacun pour soi
-- (16 personnes au plus), sans dé ni Coup du sort, sur une sélection de cartes (deck).
-- positions sert alors de score : chaque personne est sa propre équipe.
begin;

alter table board_rooms add column if not exists game text not null default 'board'
  check (game in ('board', 'quiz', 'mime', 'list', 'impostor'));
alter table board_rooms add column if not exists deck text[] not null default '{}';
grant update (deck) on board_rooms to authenticated;

alter table board_rooms drop constraint board_rooms_size;
alter table board_rooms add constraint board_rooms_size check (
  coalesce(array_length(positions, 1), 0) <= 16
  and octet_length(deck::text) <= 10000
  and octet_length(merges::text) <= 50000
  and octet_length(rejected::text) <= 50000
);
alter table board_players drop constraint if exists board_players_team_check;
alter table board_players add constraint board_players_team_check check (team between 1 and 16);
alter table board_rooms drop constraint if exists board_rooms_challenge_result_check;
alter table board_rooms add constraint board_rooms_challenge_result_check
  check (challenge_result between 0 and 16);

drop function if exists board_create_room(int);

create or replace function board_create_room(p_board_size int, p_game text) returns board_rooms
language plpgsql security definer set search_path = public as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  new_code text;
  new_room board_rooms;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if (
    select count(*) from board_rooms
    where tv_user_id = auth.uid() and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Trop de parties créées, réessayez dans une heure.' using errcode = 'GA001';
  end if;
  for attempt in 1..20 loop
    select string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '')
    into new_code from generate_series(1, 4);
    insert into board_rooms (code, board_size, tv_user_id, game, solo)
    values (new_code, p_board_size, auth.uid(), p_game, p_game <> 'board')
    on conflict (code) do nothing
    returning * into new_room;
    if new_room.id is not null then
      insert into board_room_members (room_id, user_id) values (new_room.id, auth.uid());
      return new_room;
    end if;
  end loop;
  raise exception 'Impossible de créer une partie, réessayez.' using errcode = 'GA001';
end;
$$;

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
    if room.game = 'board' and total > 8 then
      raise exception 'Chacun pour soi : 8 joueur·euse·s au plus.' using errcode = 'GA001';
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

-- Jeu seul : la carte suivante arrive directement, et la partie s'arrête après la dernière.
create or replace function board_next_turn(p_room_id uuid, p_expected_turn int, p_positions int[]) returns void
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
      status = case
        when game = 'board' then
          case when turn >= rounds * array_length(positions, 1) then 'ended' else 'rolling' end
        else
          case when round >= cardinality(deck) then 'ended' else 'landed' end
      end,
      die = null, question_id = null, fate_card = null, round_ends_at = null
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'ended');
end;
$$;

revoke execute on function board_create_room(int, text) from public, anon;
grant execute on function board_create_room(int, text) to authenticated;

commit;
