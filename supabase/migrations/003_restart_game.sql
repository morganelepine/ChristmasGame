-- « Rejouer » : remet la salle en attente avec les mêmes joueur·euse·s, scores à zéro.
-- security definer car la clé publique n'a pas le droit de supprimer des réponses.
create or replace function restart_game(p_room_id uuid, p_deck text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from rooms where id = p_room_id and status = 'ended') then
    return;
  end if;
  delete from answers where room_id = p_room_id;
  update players set score = 0 where room_id = p_room_id;
  update rooms
  set status = 'lobby',
      deck = p_deck,
      round = 0,
      scored_round = 0,
      merges = '{}'::jsonb,
      rejected = '{}',
      round_ends_at = null
  where id = p_room_id;
end;
$$;

grant execute on function restart_game(uuid, text[]) to anon;
