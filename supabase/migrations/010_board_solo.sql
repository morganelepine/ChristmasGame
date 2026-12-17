-- Mode « chacun pour soi » : au lancement, chaque personne devient sa propre équipe
-- (dans l'ordre d'inscription). 8 personnes au plus : un pion par personne.
alter table board_rooms add column solo boolean not null default false;
grant update (solo) on board_rooms to authenticated;

create or replace function board_start_game(p_room_id uuid, p_rounds int) returns void
language plpgsql security definer set search_path = public as $$
declare
  is_solo boolean;
  total int;
  placed int;
  team_count int;
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select solo into is_solo from board_rooms where id = p_room_id and status = 'lobby';
  if not found then
    return;
  end if;
  select count(*), count(team), count(distinct team)
  into total, placed, team_count
  from board_players where room_id = p_room_id;

  if is_solo then
    if total < 2 then
      raise exception 'Il faut au moins 2 joueur·euse·s.' using errcode = 'GA001';
    end if;
    if total > 8 then
      raise exception 'Chacun pour soi : 8 joueur·euse·s au plus.' using errcode = 'GA001';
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
  set status = 'rolling', rounds = p_rounds, positions = array_fill(0, array[team_count]),
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;
