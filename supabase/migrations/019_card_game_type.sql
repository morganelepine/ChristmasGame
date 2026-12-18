-- Esprit commun et « Qui de nous ? » deviennent deux jeux distincts : chaque partie n'utilise
-- que les cartes de son jeu. Les parties existantes restent des parties d'Esprit commun.
alter table rooms add column if not exists game text not null default 'common'
  check (game in ('common', 'who'));

drop function if exists create_room(text[]);

create or replace function create_room(p_game text, p_deck text[]) returns rooms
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
    insert into rooms (code, game, deck, tv_user_id) values (new_code, p_game, p_deck, auth.uid())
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

revoke execute on function create_room(text, text[]) from public, anon;
grant execute on function create_room(text, text[]) to authenticated;
