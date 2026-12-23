-- Jeu de cartes sans écran partagé : la partie se crée sur un téléphone, et chaque téléphone
-- affiche le code, les réponses de tout le monde et le classement.
alter table rooms add column if not exists shared_screen boolean not null default true;

drop function if exists create_room(text, text[]);

create or replace function create_room(p_game text, p_deck text[], p_shared_screen boolean default true)
returns rooms
language plpgsql security definer set search_path = public as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  new_code text;
  new_room rooms;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if (
    select count(*) from rooms
    where tv_user_id = auth.uid() and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Trop de parties créées, réessayez dans une heure.' using errcode = 'GA001';
  end if;
  for attempt in 1..20 loop
    select string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '')
    into new_code from generate_series(1, 4);
    insert into rooms (code, game, deck, tv_user_id, shared_screen)
    values (new_code, p_game, p_deck, auth.uid(), p_shared_screen)
    on conflict (code) do nothing
    returning * into new_room;
    if new_room.id is not null then
      insert into room_members (room_id, user_id) values (new_room.id, auth.uid());
      return new_room;
    end if;
  end loop;
  raise exception 'Impossible de créer une partie, réessayez.' using errcode = 'GA001';
end;
$$;

-- Sans écran partagé, personne ne peut remplacer un·e hôte·sse dont le téléphone s'est éteint :
-- chaque joueur·euse peut alors reprendre le rôle. La base ne sait pas qui est connecté : c'est
-- le téléphone qui ne le propose qu'après 30 secondes d'absence de l'hôte·sse.
create or replace function take_host(p_room_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update rooms r set host_player_id = p.id
  from players p
  where r.id = p_room_id and not r.shared_screen
    and p.room_id = r.id and p.user_id = auth.uid();
  if not found then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function create_room(text, text[], boolean), take_host(uuid) from public, anon;
grant execute on function create_room(text, text[], boolean), take_host(uuid) to authenticated;
