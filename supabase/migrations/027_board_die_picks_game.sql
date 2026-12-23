-- Plateau : les pions n'avancent plus qu'avec les cases gagnées, donc leur place est le score.
-- Le dé choisit seulement le jeu (1 Culture G … 6 Imposteur, calculé côté client) et ne
-- déplace plus le pion. Le Coup du sort se tire quand les cases gagnées arrêtent le pion de
-- l'équipe dont c'est le tour sur une case Coup du sort.
begin;

create or replace function board_roll(p_room_id uuid, p_expected_turn int) returns void
language plpgsql security definer set search_path = public as $$
declare
  roll int := 1 + floor(random() * 6)::int;
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = roll
  where id = p_room_id and status = 'rolling' and turn = p_expected_turn;
end;
$$;

-- Carte « Rennes en forme » (fate-13 dans src/data/board.ts) : relancer le dé, donc jouer un
-- autre jeu. Seule cette carte le permet : sinon, relancer servirait à échapper à une carte.
create or replace function board_roll_again(p_room_id uuid, p_expected_turn int) returns void
language plpgsql security definer set search_path = public as $$
declare
  roll int := 1 + floor(random() * 6)::int;
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = roll, fate_card = null
  where id = p_room_id and status = 'fate' and fate_card = 'fate-13' and turn = p_expected_turn;
end;
$$;

-- L'hôte·sse avance les pions ; la carte est choisie par son téléphone (tirage reproductible).
create or replace function board_land_on_fate(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_card text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if char_length(p_card) > 40 then
    raise exception 'Carte invalide.' using errcode = 'GA001';
  end if;
  if cardinality(p_positions) <> (select cardinality(positions) from board_rooms where id = p_room_id)
    or exists (select 1 from unnest(p_positions) as position where position < 0) then
    raise exception 'Positions invalides.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'fate', fate_card = p_card, positions = p_positions
  where id = p_room_id and status = 'reveal' and turn = p_expected_turn and game = 'board';
end;
$$;

revoke execute on function board_land_on_fate(uuid, int, int[], text) from public, anon;
grant execute on function board_land_on_fate(uuid, int, int[], text) to authenticated;

-- Plus de case Coup du sort tirée depuis le dé.
drop function if exists board_draw_fate(uuid, int, text);

commit;
