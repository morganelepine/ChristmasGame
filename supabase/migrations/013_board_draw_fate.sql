-- L'équipe qui tombe sur Coup du sort tire elle-même sa carte, comme pour le dé.
-- La carte est choisie par le client (même tirage sur tous les écrans) ; p_expected_turn
-- évite un double tirage.
create or replace function board_draw_fate(p_room_id uuid, p_expected_turn int, p_card text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (
    board_can_control(p_room_id)
    or exists (
      select 1 from board_players p join board_rooms r on r.id = p.room_id
      where p.room_id = p_room_id and p.user_id = auth.uid() and p.team = r.active_team
    )
  ) then
    raise exception 'Ce n''est pas à votre équipe de tirer la carte.' using errcode = 'GA001';
  end if;
  if char_length(p_card) > 40 then
    raise exception 'Carte invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'fate', fate_card = p_card
  where id = p_room_id and status = 'landed' and turn = p_expected_turn;
end;
$$;

revoke execute on function board_draw_fate(uuid, int, text) from public, anon;
grant execute on function board_draw_fate(uuid, int, text) to authenticated;
