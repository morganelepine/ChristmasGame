-- Une partie du jeu de cartes passe de 50 à 20 personnes au plus : au-delà, la TV devient illisible.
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
