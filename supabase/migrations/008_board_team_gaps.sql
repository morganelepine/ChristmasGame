-- Les équipes choisies peuvent laisser un trou (1 et 3) : elles sont renumérotées 1..n au lancement.
create or replace function board_start_game(p_room_id uuid, p_rounds int) returns void
language plpgsql security definer set search_path = public as $$
declare
  total int;
  placed int;
  team_count int;
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'lobby') then
    return;
  end if;
  select count(*), count(team), count(distinct team)
  into total, placed, team_count
  from board_players where room_id = p_room_id;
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
  update board_rooms
  set status = 'rolling', rounds = p_rounds, positions = array_fill(0, array[team_count]),
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;
