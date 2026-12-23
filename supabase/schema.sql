-- À exécuter une fois dans Supabase : SQL Editor > New query > Run.
-- Avant : activer Authentication > Sign In / Providers > « Allow anonymous sign-ins ».
-- Pas de comptes : chaque appareil reçoit une identité anonyme. Il faut le code d'une partie
-- pour la lire, et seul·e l'hôte·sse (ou l'écran qui l'a créée) peut la piloter.

create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  game text not null default 'common' check (game in ('common', 'who')),
  status text not null default 'lobby' check (status in ('lobby', 'answering', 'grouping', 'reveal', 'ended')),
  deck text[] not null,
  round int not null default 0,
  timer_seconds int not null default 45 check (timer_seconds between 10 and 300),
  round_ends_at timestamptz,
  merges jsonb not null default '{}'::jsonb,
  rejected text[] not null default '{}',
  scored_round int not null default 0,
  host_player_id uuid,
  tv_user_id uuid,
  created_at timestamptz not null default now(),
  constraint rooms_size check (
    octet_length(deck::text) <= 10000
    and octet_length(merges::text) <= 50000
    and octet_length(rejected::text) <= 50000
  )
);

create table players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  score int not null default 0,
  user_id uuid,
  -- Appareil qui demande à reprendre cette place.
  claimed_by uuid,
  created_at timestamptz not null default now(),
  unique (room_id, name),
  unique (room_id, user_id)
);

create table answers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  round int not null,
  player_id uuid not null references players (id) on delete cascade,
  most text not null default '' check (char_length(most) <= 60),
  least text not null default '' check (char_length(least) <= 60),
  created_at timestamptz not null default now(),
  unique (room_id, round, player_id)
);

create index players_room_idx on players (room_id);
create index answers_room_round_idx on answers (room_id, round);

alter table rooms enable row level security;
alter table players enable row level security;
alter table answers enable row level security;

-- Appareils qui ont saisi le code d'une partie.
create table room_members (
  room_id uuid not null references rooms (id) on delete cascade,
  user_id uuid not null,
  primary key (room_id, user_id)
);

create table wrong_codes (
  user_id uuid not null,
  created_at timestamptz not null default now()
);

create index wrong_codes_user_idx on wrong_codes (user_id, created_at);
create index rooms_tv_user_idx on rooms (tv_user_id, created_at);

alter table room_members enable row level security;
alter table wrong_codes enable row level security;

-- Fonctions utilisées par les règles d'accès. « security definer » : elles lisent les
-- tables sans repasser par ces mêmes règles (sinon, récursion infinie).
create or replace function is_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from room_members where room_id = p_room_id and user_id = auth.uid()
  );
$$;

-- L'écran qui a créé la partie et l'hôte·sse la pilotent.
create or replace function can_control(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from rooms r
    left join players host on host.id = r.host_player_id and host.room_id = r.id
    where r.id = p_room_id
      and auth.uid() in (r.tv_user_id, host.user_id)
  );
$$;

-- La base tire le code : impossible de choisir celui d'une autre partie.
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

-- Connaître le code donne accès à la partie. Les codes faux sont comptés, pour
-- empêcher de tous les essayer. Renvoie null si la partie n'existe pas.
create or replace function enter_room(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  found_id uuid;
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

-- Inscription + attribution du rôle d'hôte·sse à la première personne inscrite, en une seule transaction.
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
  if (select count(*) from players where room_id = p_room_id) >= 16 then
    raise exception 'Cette partie est complète.' using errcode = 'GA001';
  end if;
  update players set claimed_by = null where room_id = p_room_id and claimed_by = auth.uid();
  insert into players (room_id, name, user_id) values (p_room_id, trim(p_name), auth.uid())
  returning * into new_player;
  update rooms set host_player_id = new_player.id where id = p_room_id and host_player_id is null;
  return new_player;
end;
$$;

-- Reprendre sa place depuis un autre appareil : demande, puis accord de l'hôte·sse ou de la TV.
create or replace function request_claim(p_player_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  target_room uuid;
begin
  select room_id into target_room from players where id = p_player_id;
  if target_room is null or not is_member(target_room) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if exists (select 1 from players where room_id = target_room and user_id = auth.uid()) then
    raise exception 'Vous jouez déjà dans cette partie.' using errcode = 'GA001';
  end if;
  update players set claimed_by = null
  where room_id = target_room and claimed_by = auth.uid() and id <> p_player_id;
  update players set claimed_by = auth.uid()
  where id = p_player_id and (claimed_by is null or claimed_by = auth.uid());
  if not found then
    raise exception 'Quelqu''un demande déjà cette place.' using errcode = 'GA001';
  end if;
end;
$$;

create or replace function answer_claim(p_player_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from players where id = p_player_id and can_control(room_id)) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  update players
  set user_id = case when p_accept then claimed_by else user_id end, claimed_by = null
  where id = p_player_id and claimed_by is not null;
end;
$$;

-- L'heure de fin vient du serveur pour que tous les appareils partagent le même timer.
-- p_expected_round évite de sauter une carte en cas de double clic.
create or replace function start_round(p_room_id uuid, p_expected_round int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  update rooms
  set status = 'answering',
      round = round + 1,
      merges = '{}'::jsonb,
      rejected = '{}',
      round_ends_at = now() + make_interval(secs => timer_seconds)
  where id = p_room_id
    and round = p_expected_round
    and round < coalesce(array_length(deck, 1), 0);
end;
$$;

create or replace function restart_game(p_room_id uuid, p_deck text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if not exists (select 1 from rooms where id = p_room_id and status = 'ended') then
    return;
  end if;
  delete from answers where room_id = p_room_id;
  update players set score = 0 where room_id = p_room_id;
  update rooms
  set status = 'lobby', deck = p_deck, round = 0, scored_round = 0,
      merges = '{}'::jsonb, rejected = '{}', round_ends_at = null
  where id = p_room_id;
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
  where r.id = p_room_id and p.room_id = r.id and p.user_id = auth.uid();
  if not found then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
end;
$$;

create function server_now() returns timestamptz language sql stable as $$ select now() $$;

-- Lecture : uniquement les parties dont on a saisi le code.
create policy "rooms read" on rooms for select to authenticated using (is_member(id));
create policy "players read" on players for select to authenticated using (is_member(room_id));
create policy "answers read" on answers for select to authenticated using (is_member(room_id));

create policy "rooms update" on rooms for update to authenticated using (can_control(id));
create policy "players update" on players for update to authenticated using (can_control(room_id));

-- Pas de policy update/delete : une réponse envoyée est définitive.
-- 3 s de marge pour la latence réseau après la fin du timer.
create policy "answers insert while answering" on answers for insert to authenticated with check (
  exists (
    select 1 from players p
    where p.id = answers.player_id
      and p.room_id = answers.room_id
      and p.user_id = (select auth.uid())
  )
  and exists (
    select 1 from rooms r
    where r.id = answers.room_id
      and r.status = 'answering'
      and r.round = answers.round
      and now() <= r.round_ends_at + interval '3 seconds'
  )
);

-- Supabase donne tous les droits par défaut : on retire tout, puis on rend le strict nécessaire.
-- room_members et wrong_codes ne sont accessibles qu'à travers les fonctions.
revoke all on rooms, players, answers, room_members, wrong_codes from public, anon, authenticated;
grant select on rooms, players, answers to authenticated;
grant update (status, deck, timer_seconds, merges, rejected, scored_round, host_player_id) on rooms to authenticated;
grant update (score) on players to authenticated;
grant insert (room_id, round, player_id, most, least) on answers to authenticated;

revoke execute on function
  is_member(uuid), can_control(uuid), create_room(text, text[]), enter_room(text), join_room(uuid, text),
  request_claim(uuid), answer_claim(uuid, boolean), start_round(uuid, int), restart_game(uuid, text[]),
  take_host(uuid)
from public, anon;
grant execute on function
  is_member(uuid), can_control(uuid), create_room(text, text[]), enter_room(text), join_room(uuid, text),
  request_claim(uuid), answer_claim(uuid, boolean), start_round(uuid, int), restart_game(uuid, text[]),
  take_host(uuid)
to authenticated;
grant execute on function server_now() to anon, authenticated;

alter publication supabase_realtime add table rooms, players, answers;

-- Nettoyage : chaque lundi (4 h UTC), suppression des parties de plus de 7 jours
-- et des identités anonymes de plus de 30 jours.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'delete-old-rooms',
  '0 4 * * 1',
  $$
    delete from public.rooms where created_at < now() - interval '7 days';
    delete from public.wrong_codes where created_at < now() - interval '1 day';
    delete from auth.users where is_anonymous and created_at < now() - interval '30 days';
  $$
);
