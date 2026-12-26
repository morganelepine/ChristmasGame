-- Plus de Coups du sort : la hotte déborde après 3 lancers sans carte, et la table vote
-- régulièrement entre deux cartes (statut « vote »). Le carambolage est dans l'application.
-- « Rennes en forme » a maintenant un identifiant fixe, qui ne dépend plus de l'ordre des cartes.
-- À lancer après 034 et juste avant la mise en ligne : la nouvelle version en a besoin.
begin;

alter table board_rooms add column sack int not null default 0;
alter table board_players add column vote int check (vote in (0, 1));

alter table board_rooms drop constraint board_rooms_status_check;
alter table board_rooms add constraint board_rooms_status_check check (
  status in (
    'lobby', 'rolling', 'landed', 'answering', 'grouping', 'reveal', 'vote', 'fate', 'streak',
    'challenge', 'ended'
  )
);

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

  update board_players set vote = null where room_id = p_room_id and vote is not null;
  update board_rooms
  set status = case when game = 'board' then 'rolling' else 'landed' end,
      rounds = p_rounds, positions = array_fill(0, array[team_count]),
      streaks = array_fill(0, array[team_count]), sack = 0,
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;

-- Carte « Rennes en forme » (roll-again dans src/data/board.ts) : relancer le dé, donc jouer un
-- autre jeu. Seule cette carte le permet : sinon, relancer servirait à échapper à une carte.
create or replace function board_roll_again(p_room_id uuid, p_expected_turn int, p_die int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  if p_die not between 1 and 6 then
    raise exception 'Dé invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = p_die, fate_card = null
  where id = p_room_id and status = 'fate' and fate_card = 'roll-again' and turn = p_expected_turn;
end;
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
  set positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks),
      sack = case when status = 'reveal' then sack + 1 else sack end
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'vote', 'streak', 'ended')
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
  set status = 'fate', fate_card = p_card, sack = 0,
      positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and status in ('reveal', 'vote') and turn = p_expected_turn and game = 'board';
  if found then
    -- Effacés maintenant : au vote suivant, aucun écran ne voit d'anciens votes.
    update board_players set vote = null where room_id = p_room_id and vote is not null;
  end if;
end;
$$;

-- Les pions avancent, puis toute la table vote entre deux cartes, les mêmes sur chaque écran
-- (src/lib/boardRules.ts, voteCards). board_land_on_fate joue la carte choisie.
create or replace function board_start_vote(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_streaks int[]
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform board_check_moves(p_room_id, p_positions, p_streaks);
  update board_rooms
  set status = 'vote', round_ends_at = null,
      positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and status = 'reveal' and turn = p_expected_turn and game = 'board';
end;
$$;

create or replace function board_vote_card(p_room_id uuid, p_choice int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'vote') then
    raise exception 'Le vote est terminé.' using errcode = 'GA001';
  end if;
  update board_players set vote = p_choice
  where room_id = p_room_id and user_id = auth.uid() and vote is null;
end;
$$;

revoke execute on function
  board_start_vote(uuid, int, int[], int[]), board_vote_card(uuid, int)
from public, anon;
grant execute on function
  board_start_vote(uuid, int, int[], int[]), board_vote_card(uuid, int)
to authenticated;

commit;
