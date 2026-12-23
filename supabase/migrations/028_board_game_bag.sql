-- Sac de jeux : chaque jeu sort une fois avant qu'un jeu revienne. Le téléphone qui lance
-- tire le jeu dans le sac (src/lib/boardRules.ts, nextGame) et envoie la face du dé.
begin;

drop function if exists board_roll(uuid, int);
drop function if exists board_roll_again(uuid, int);

create function board_roll(p_room_id uuid, p_expected_turn int, p_die int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  if p_die not between 1 and 6 then
    raise exception 'Dé invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = p_die
  where id = p_room_id and status = 'rolling' and turn = p_expected_turn;
end;
$$;

-- Carte « Rennes en forme » (fate-13 dans src/data/board.ts) : relancer le dé, donc jouer un
-- autre jeu. Seule cette carte le permet : sinon, relancer servirait à échapper à une carte.
create function board_roll_again(p_room_id uuid, p_expected_turn int, p_die int) returns void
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
  where id = p_room_id and status = 'fate' and fate_card = 'fate-13' and turn = p_expected_turn;
end;
$$;

revoke execute on function board_roll(uuid, int, int) from public, anon;
grant execute on function board_roll(uuid, int, int) to authenticated;
revoke execute on function board_roll_again(uuid, int, int) from public, anon;
grant execute on function board_roll_again(uuid, int, int) to authenticated;

commit;
