-- Jeu de plateau : tables à part, le jeu de cartes (rooms, players, answers) n'est pas modifié.
-- À exécuter après schema.sql (réutilise wrong_codes et server_now) : SQL Editor > New query > Run.
begin;

create table board_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'lobby' check (
    status in ('lobby', 'rolling', 'landed', 'answering', 'grouping', 'reveal', 'fate', 'ended')
  ),
  board_size int not null check (board_size between 10 and 100),
  -- Nombre de lancers par équipe avant la fin de la partie.
  rounds int not null default 8 check (rounds between 1 and 30),
  -- Chemin parcouru par chaque équipe, boucles comprises : la case est position % board_size.
  positions int[] not null default '{}',
  -- Numéro du lancer en cours, toutes équipes confondues.
  turn int not null default 0,
  active_team int,
  die int check (die between 1 and 6),
  question_id text check (char_length(question_id) <= 40),
  fate_card text check (char_length(fate_card) <= 40),
  -- Numéro de la question en cours, pour rattacher les réponses.
  round int not null default 0,
  timer_seconds int not null default 30 check (timer_seconds between 10 and 300),
  round_ends_at timestamptz,
  merges jsonb not null default '{}'::jsonb,
  rejected text[] not null default '{}',
  host_player_id uuid,
  tv_user_id uuid,
  created_at timestamptz not null default now(),
  constraint board_rooms_size check (
    coalesce(array_length(positions, 1), 0) <= 8
    and octet_length(merges::text) <= 50000
    and octet_length(rejected::text) <= 50000
  )
);

create table board_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references board_rooms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  user_id uuid,
  team int check (team between 1 and 8),
  -- Numéro collé sur le cadeau que la personne a en main.
  gift int not null,
  -- Dernier lancer (turn) pendant lequel ce cadeau ne peut pas être pris.
  frozen_until int not null default 0,
  created_at timestamptz not null default now(),
  unique (room_id, name),
  unique (room_id, user_id),
  -- Vérifié en fin d'instruction : un échange en une seule requête reste possible.
  constraint board_players_gift unique (room_id, gift) deferrable initially immediate
);

-- Une réponse par équipe : les coéquipier·ère·s se concertent, l'un·e envoie.
create table board_answers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references board_rooms (id) on delete cascade,
  round int not null,
  team int not null,
  player_id uuid not null references board_players (id) on delete cascade,
  choice int check (choice between 0 and 3),
  most text not null default '' check (char_length(most) <= 60),
  least text not null default '' check (char_length(least) <= 60),
  -- Heure du serveur : départage les équipes les plus rapides.
  created_at timestamptz not null default now(),
  unique (room_id, round, team)
);

create table board_room_members (
  room_id uuid not null references board_rooms (id) on delete cascade,
  user_id uuid not null,
  primary key (room_id, user_id)
);

create index board_players_room_idx on board_players (room_id);
create index board_answers_room_round_idx on board_answers (room_id, round);
create index board_rooms_tv_user_idx on board_rooms (tv_user_id, created_at);

alter table board_rooms enable row level security;
alter table board_players enable row level security;
alter table board_answers enable row level security;
alter table board_room_members enable row level security;

create or replace function board_is_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from board_room_members where room_id = p_room_id and user_id = auth.uid()
  );
$$;

create or replace function board_can_control(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from board_rooms r
    left join board_players host on host.id = r.host_player_id and host.room_id = r.id
    where r.id = p_room_id
      and auth.uid() in (r.tv_user_id, host.user_id)
  );
$$;

create or replace function board_create_room(p_board_size int) returns board_rooms
language plpgsql security definer set search_path = public as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  new_code text;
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
    select string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '')
    into new_code from generate_series(1, 4);
    insert into board_rooms (code, board_size, tv_user_id) values (new_code, p_board_size, auth.uid())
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

-- Les codes faux sont comptés avec ceux du jeu de cartes (même table wrong_codes).
create or replace function board_enter_room(p_code text) returns uuid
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

-- Chaque inscrit·e reçoit le numéro suivant, à coller sur son cadeau.
create or replace function board_join_room(p_room_id uuid, p_name text) returns board_players
language plpgsql security definer set search_path = public as $$
declare
  new_player board_players;
begin
  if not board_is_member(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform 1 from board_rooms where id = p_room_id for update;
  select * into new_player from board_players where room_id = p_room_id and user_id = auth.uid();
  if found then
    return new_player;
  end if;
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'lobby') then
    raise exception 'La partie a déjà commencé.' using errcode = 'GA001';
  end if;
  if (select count(*) from board_players where room_id = p_room_id) >= 16 then
    raise exception 'Cette partie est complète.' using errcode = 'GA001';
  end if;
  insert into board_players (room_id, name, user_id, gift)
  values (
    p_room_id, trim(p_name), auth.uid(),
    (select coalesce(max(gift), 0) + 1 from board_players where room_id = p_room_id)
  )
  returning * into new_player;
  update board_rooms set host_player_id = new_player.id where id = p_room_id and host_player_id is null;
  return new_player;
end;
$$;

create or replace function board_choose_team(p_room_id uuid, p_team int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'lobby') then
    raise exception 'La partie a déjà commencé.' using errcode = 'GA001';
  end if;
  update board_players set team = p_team where room_id = p_room_id and user_id = auth.uid();
end;
$$;

-- Équipes numérotées 1..n sans trou, au moins 2, tout le monde placé.
create or replace function board_start_game(p_room_id uuid, p_rounds int) returns void
language plpgsql security definer set search_path = public as $$
declare
  total int;
  placed int;
  team_count int;
  highest int;
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select count(*), count(team), count(distinct team), coalesce(max(team), 0)
  into total, placed, team_count, highest
  from board_players where room_id = p_room_id;
  if placed < total or team_count < 2 or team_count <> highest then
    raise exception 'Chaque joueur·euse doit choisir une équipe (au moins 2 équipes).' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'rolling', rounds = p_rounds, positions = array_fill(0, array[team_count]),
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;

-- Le dé est tiré par le serveur. p_expected_turn évite un double lancer.
create or replace function board_roll(p_room_id uuid, p_expected_turn int) returns void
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
  set status = 'landed', die = roll, positions[active_team] = positions[active_team] + roll
  where id = p_room_id and status = 'rolling' and turn = p_expected_turn;
end;
$$;

-- L'heure de fin vient du serveur pour que tous les appareils partagent le même timer.
create or replace function board_start_question(p_room_id uuid, p_expected_round int, p_question_id text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  update board_rooms
  set status = 'answering', round = round + 1, question_id = p_question_id,
      merges = '{}'::jsonb, rejected = '{}',
      round_ends_at = now() + make_interval(secs => timer_seconds)
  where id = p_room_id and round = p_expected_round and status = 'landed';
end;
$$;

create or replace function board_next_turn(p_room_id uuid, p_expected_turn int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  update board_rooms
  set turn = turn + 1,
      active_team = turn % array_length(positions, 1) + 1,
      status = case when turn >= rounds * array_length(positions, 1) then 'ended' else 'rolling' end,
      die = null, question_id = null, fate_card = null, round_ends_at = null
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'ended');
end;
$$;

-- Échange, rotation ou vol de cadeaux en une seule instruction : jamais deux fois le même numéro.
create or replace function board_set_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if cardinality(p_players) <> cardinality(p_gifts) then
    raise exception 'Échange de cadeaux invalide.' using errcode = 'GA001';
  end if;
  update board_players p set gift = g.gift
  from unnest(p_players, p_gifts) as g(id, gift)
  where p.id = g.id and p.room_id = p_room_id;
end;
$$;

create policy "board rooms read" on board_rooms for select to authenticated using (board_is_member(id));
create policy "board players read" on board_players for select to authenticated using (board_is_member(room_id));
create policy "board answers read" on board_answers for select to authenticated using (board_is_member(room_id));

create policy "board rooms update" on board_rooms for update to authenticated using (board_can_control(id));
create policy "board players update" on board_players for update to authenticated using (board_can_control(room_id));

-- Une réponse par équipe, définitive, envoyée par un·e membre de l'équipe avant la fin du timer (+3 s de marge).
create policy "board answers insert while answering" on board_answers for insert to authenticated with check (
  exists (
    select 1 from board_players p
    where p.id = board_answers.player_id
      and p.room_id = board_answers.room_id
      and p.team = board_answers.team
      and p.user_id = (select auth.uid())
  )
  and exists (
    select 1 from board_rooms r
    where r.id = board_answers.room_id
      and r.status = 'answering'
      and r.round = board_answers.round
      and now() <= r.round_ends_at + interval '3 seconds'
  )
);

revoke all on board_rooms, board_players, board_answers, board_room_members from public, anon, authenticated;
grant select on board_rooms, board_players, board_answers to authenticated;
grant update (status, timer_seconds, positions, fate_card, merges, rejected, host_player_id) on board_rooms to authenticated;
grant update (team, frozen_until) on board_players to authenticated;
grant insert (room_id, round, team, player_id, choice, most, least) on board_answers to authenticated;

revoke execute on function
  board_is_member(uuid), board_can_control(uuid), board_create_room(int), board_enter_room(text),
  board_join_room(uuid, text), board_choose_team(uuid, int), board_start_game(uuid, int),
  board_roll(uuid, int), board_start_question(uuid, int, text), board_next_turn(uuid, int),
  board_set_gifts(uuid, uuid[], int[])
from public, anon;
grant execute on function
  board_is_member(uuid), board_can_control(uuid), board_create_room(int), board_enter_room(text),
  board_join_room(uuid, text), board_choose_team(uuid, int), board_start_game(uuid, int),
  board_roll(uuid, int), board_start_question(uuid, int, text), board_next_turn(uuid, int),
  board_set_gifts(uuid, uuid[], int[])
to authenticated;

alter publication supabase_realtime add table board_rooms, board_players, board_answers;

commit;

-- Même nettoyage que les parties du jeu de cartes, dans un job à part.
select cron.schedule(
  'delete-old-board-rooms',
  '0 4 * * 1',
  $$ delete from public.board_rooms where created_at < now() - interval '7 days' $$
);
