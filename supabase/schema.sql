-- À exécuter une fois dans Supabase : SQL Editor > New query > Run.
-- Pas de comptes : la clé publique (anon) peut lire et écrire. Les réponses
-- sont verrouillées en base (aucune modification possible après envoi).

create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'lobby' check (status in ('lobby', 'answering', 'grouping', 'reveal', 'ended')),
  deck text[] not null,
  round int not null default 0,
  timer_seconds int not null default 45 check (timer_seconds between 10 and 300),
  round_ends_at timestamptz,
  merges jsonb not null default '{}'::jsonb,
  rejected text[] not null default '{}',
  scored_round int not null default 0,
  host_player_id uuid,
  created_at timestamptz not null default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  score int not null default 0,
  created_at timestamptz not null default now(),
  unique (room_id, name)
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

create policy "rooms read" on rooms for select using (true);
create policy "rooms create" on rooms for insert with check (true);
create policy "rooms update" on rooms for update using (true);

create policy "players read" on players for select using (true);
create policy "players update" on players for update using (true);

create policy "answers read" on answers for select using (true);
-- Pas de policy update/delete : une réponse envoyée est définitive.
-- 3 s de marge pour la latence réseau après la fin du timer.
create policy "answers insert while answering" on answers for insert with check (
  exists (
    select 1 from rooms r
    where r.id = answers.room_id
      and r.status = 'answering'
      and r.round = answers.round
      and now() <= r.round_ends_at + interval '3 seconds'
  )
);

-- Inscription + attribution du rôle d'hôte·sse à la première personne inscrite, en une seule transaction.
create function join_room(p_room_id uuid, p_name text) returns players
language plpgsql security definer set search_path = public as $$
declare
  new_player players;
begin
  insert into players (room_id, name) values (p_room_id, trim(p_name)) returning * into new_player;
  update rooms set host_player_id = new_player.id where id = p_room_id and host_player_id is null;
  return new_player;
end;
$$;

-- L'heure de fin vient du serveur pour que tous les appareils partagent le même timer.
-- p_expected_round évite de sauter une carte en cas de double clic.
create function start_round(p_room_id uuid, p_expected_round int) returns void
language sql as $$
  update rooms
  set status = 'answering',
      round = round + 1,
      merges = '{}'::jsonb,
      rejected = '{}',
      round_ends_at = now() + make_interval(secs => timer_seconds)
  where id = p_room_id
    and round = p_expected_round
    and round < coalesce(array_length(deck, 1), 0);
$$;

create function restart_game(p_room_id uuid, p_deck text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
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

create function server_now() returns timestamptz language sql stable as $$ select now() $$;

grant select, insert, update on rooms to anon;
grant select, update on players to anon;
grant select, insert on answers to anon;
grant execute on function join_room(uuid, text) to anon;
grant execute on function start_round(uuid, int) to anon;
grant execute on function restart_game(uuid, text[]) to anon;
grant execute on function server_now() to anon;

alter publication supabase_realtime add table rooms, players, answers;

-- Nettoyage : chaque lundi (4 h UTC), suppression des parties de plus de 7 jours.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'delete-old-rooms',
  '0 4 * * 1',
  $$ delete from public.rooms where created_at < now() - interval '7 days' $$
);
