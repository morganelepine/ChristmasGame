-- Nettoyage du schéma :
-- - les points d'une carte sont ajoutés en une seule fonction, qui verrouille aussi la manche ;
-- - relancer une partie seule envoie le nouveau paquet dans le même appel ;
-- - le statut « mime » devient « challenge » : il sert aux trois épreuves (Mime, Cite 5, Imposteur) ;
-- - les jeux seuls restent en chacun pour soi, et les droits que l'application n'utilise plus
--   sont retirés ;
-- - le code de partie et le contrôle des codes faux sont partagés par les deux jeux ;
-- - les index déjà couverts par une contrainte d'unicité sont supprimés.
-- À déployer en même temps que le code qui appelle apply_scores et board_start_challenge.
begin;

-- Fonctions partagées, appelées seulement par les fonctions ci-dessous.
create or replace function random_room_code() returns text
language sql volatile set search_path = public as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 24)::int, 1), '')
  from generate_series(1, 4);
$$;

-- Les codes faux sont comptés pour les deux jeux, pour empêcher de tous les essayer.
create or replace function check_wrong_codes() returns void
language plpgsql stable set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if (
    select count(*) from wrong_codes
    where user_id = auth.uid() and created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'Trop de codes erronés, réessayez dans une heure.' using errcode = 'GA001';
  end if;
end;
$$;

revoke execute on function random_room_code(), check_wrong_codes() from public, anon, authenticated;

create or replace function create_room(p_game text, p_deck text[]) returns rooms
language plpgsql security definer set search_path = public as $$
declare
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
    insert into rooms (code, game, deck, tv_user_id) values (random_room_code(), p_game, p_deck, auth.uid())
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

create or replace function enter_room(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  found_id uuid;
begin
  perform check_wrong_codes();
  select id into found_id from rooms where code = p_code;
  if found_id is null then
    insert into wrong_codes (user_id) values (auth.uid());
    return null;
  end if;
  insert into room_members (room_id, user_id) values (found_id, auth.uid())
  on conflict do nothing;
  return found_id;
end;
$$;

create or replace function board_create_room(p_board_size int, p_game text) returns board_rooms
language plpgsql security definer set search_path = public as $$
declare
  new_room board_rooms;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if (
    select count(*) from board_rooms
    where tv_user_id = auth.uid() and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Trop de parties créées, réessayez dans une heure.' using errcode = 'GA001';
  end if;
  for attempt in 1..20 loop
    insert into board_rooms (code, board_size, tv_user_id, game, solo)
    values (random_room_code(), p_board_size, auth.uid(), p_game, p_game <> 'board')
    on conflict (code) do nothing
    returning * into new_room;
    if new_room.id is not null then
      insert into board_room_members (room_id, user_id) values (new_room.id, auth.uid());
      return new_room;
    end if;
  end loop;
  raise exception 'Impossible de créer une partie, réessayez.' using errcode = 'GA001';
end;
$$;

create or replace function board_enter_room(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  found_id uuid;
begin
  perform check_wrong_codes();
  select id into found_id from board_rooms where code = p_code;
  if found_id is null then
    insert into wrong_codes (user_id) values (auth.uid());
    return null;
  end if;
  insert into board_room_members (room_id, user_id) values (found_id, auth.uid())
  on conflict do nothing;
  return found_id;
end;
$$;

-- p_points : { id du joueur : points gagnés }, calculés par le téléphone de l'hôte·sse.
-- scored_round sert de verrou : les points d'une carte ne sont jamais ajoutés deux fois, et
-- score = score + points ne dépend pas d'un score lu avant (un écran en retard n'écrase rien).
create or replace function apply_scores(p_room_id uuid, p_round int, p_points jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_points) <> 'object' or exists (
    select 1 from jsonb_each(p_points)
    where case when jsonb_typeof(value) = 'number'
      then value::numeric not between 0 and 1000 or value::numeric <> trunc(value::numeric)
      else true end
  ) then
    raise exception 'Points invalides.' using errcode = 'GA001';
  end if;
  update rooms set scored_round = p_round
  where id = p_room_id and round = p_round and scored_round < p_round;
  if not found then
    return;
  end if;
  update players p set score = p.score + e.value::int
  from jsonb_each_text(p_points) e
  where p.room_id = p_room_id and p.id::text = e.key;
end;
$$;

revoke execute on function apply_scores(uuid, int, jsonb) from public, anon;
grant execute on function apply_scores(uuid, int, jsonb) to authenticated;

-- Les scores et le verrou ne bougent plus qu'à travers apply_scores et restart_game.
revoke update (scored_round) on rooms from authenticated;
revoke update (score) on players from authenticated;
drop policy if exists "players update" on players;

-- Statut des épreuves : « challenge » plutôt que « mime ».
alter table board_rooms drop constraint board_rooms_status_check;
update board_rooms set status = 'challenge' where status = 'mime';
alter table board_rooms add constraint board_rooms_status_check check (
  status in ('lobby', 'rolling', 'landed', 'answering', 'grouping', 'reveal', 'fate', 'challenge', 'ended')
);

drop function if exists board_start_mime(uuid, int, text, int);

-- Même principe que board_start_question : heure de fin donnée par le serveur, round
-- incrémenté une seule fois même en cas de double clic. Pas de réponses à enregistrer.
create or replace function board_start_challenge(
  p_room_id uuid, p_expected_round int, p_question_id text, p_seconds int
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de tirer la carte.' using errcode = 'GA001';
  end if;
  if char_length(p_question_id) > 40 then
    raise exception 'Carte invalide.' using errcode = 'GA001';
  end if;
  if p_seconds not between 10 and 300 then
    raise exception 'Durée invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'challenge', round = round + 1, question_id = p_question_id,
      round_ends_at = now() + make_interval(secs => p_seconds)
  where id = p_room_id and round = p_expected_round and status = 'landed';
end;
$$;

revoke execute on function board_start_challenge(uuid, int, text, int) from public, anon;
grant execute on function board_start_challenge(uuid, int, text, int) to authenticated;

-- Imposteur : chacun·e vote pendant la discussion, une fois, jamais pour soi-même.
drop policy if exists "board answers insert impostor vote" on board_answers;
create policy "board answers insert impostor vote" on board_answers for insert to authenticated with check (
  board_answers.per_player
  and board_answers.suspect is not null
  and board_answers.suspect <> board_answers.player_id
  and exists (
    select 1 from board_players p
    where p.id = board_answers.player_id
      and p.room_id = board_answers.room_id
      and p.team = board_answers.team
      and p.user_id = (select auth.uid())
  )
  and exists (
    select 1 from board_players s
    where s.id = board_answers.suspect
      and s.room_id = board_answers.room_id
  )
  and exists (
    select 1 from board_rooms r
    where r.id = board_answers.room_id
      and r.status = 'challenge'
      and r.round = board_answers.round
      and r.question_id like 'impostor-%'
  )
);

-- Comme dans 032, avec le nouveau paquet d'une partie seule : jamais l'ancien rejoué.
drop function if exists board_restart_game(uuid);

create or replace function board_restart_game(p_room_id uuid, p_deck text[] default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'ended') then
    return;
  end if;
  delete from board_answers where room_id = p_room_id;
  update board_rooms
  set status = 'lobby', deck = coalesce(p_deck, deck), positions = '{}', turn = 0,
      active_team = null, die = null, question_id = null, fate_card = null,
      challenge_result = null, round = 0, round_ends_at = null,
      merges = '{}'::jsonb, rejected = '{}'
  where id = p_room_id;
end;
$$;

revoke execute on function board_restart_game(uuid, text[]) from public, anon;
grant execute on function board_restart_game(uuid, text[]) to authenticated;

-- Les équipes ne changent qu'à travers board_choose_team et board_start_game : l'hôte·sse
-- n'a plus rien à modifier directement chez les joueur·euse·s.
revoke update (team) on board_players from authenticated;
drop policy if exists "board players update" on board_players;

-- La carte Coup du sort n'est posée que par board_land_on_fate.
revoke update (fate_card) on board_rooms from authenticated;

-- Les jeux seuls se jouent toujours en chacun pour soi.
update board_rooms set solo = true where game <> 'board' and not solo;
alter table board_rooms add constraint board_rooms_solo check (game = 'board' or solo);

drop index if exists players_room_idx;
drop index if exists answers_room_round_idx;
drop index if exists board_players_room_idx;
drop index if exists board_answers_room_round_idx;

commit;

-- Un seul job de nettoyage pour les deux jeux (même nom : remplace l'ancien job).
select cron.unschedule('delete-old-board-rooms')
where exists (select 1 from cron.job where jobname = 'delete-old-board-rooms');
select cron.schedule(
  'delete-old-rooms',
  '0 4 * * 1',
  $$
    delete from public.rooms where created_at < now() - interval '7 days';
    delete from public.board_rooms where created_at < now() - interval '7 days';
    delete from public.wrong_codes where created_at < now() - interval '1 day';
    delete from auth.users where is_anonymous and created_at < now() - interval '30 days';
  $$
);
