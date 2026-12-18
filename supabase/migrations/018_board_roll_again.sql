-- Carte « Rennes en forme » : l'équipe qui l'a tirée relance elle-même le dé, comme un lancer normal.
-- Seule cette carte (fate-14 dans src/data/board.ts) le permet : sinon, relancer servirait à échapper
-- à une mauvaise carte.
create or replace function board_roll_again(p_room_id uuid, p_expected_turn int) returns void
language plpgsql security definer set search_path = public as $$
declare
  roll int := 1 + floor(random() * 6)::int;
begin
  if not (
    board_can_control(p_room_id)
    or exists (
      select 1 from board_players p join board_rooms r on r.id = p.room_id
      where p.room_id = p_room_id and p.user_id = auth.uid() and p.team = r.active_team
    )
  ) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = roll, fate_card = null,
      positions[active_team] = positions[active_team] + roll
  where id = p_room_id and status = 'fate' and fate_card = 'fate-14' and turn = p_expected_turn;
end;
$$;

revoke execute on function board_roll_again(uuid, int) from public, anon;
grant execute on function board_roll_again(uuid, int) to authenticated;
