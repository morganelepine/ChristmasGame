-- Schéma complet de la base (migrations 001 à 033 comprises), pour une nouvelle base.
-- À exécuter une fois dans Supabase : SQL Editor > New query > Run.
-- Avant : activer Authentication > Sign In / Providers > « Allow anonymous sign-ins ».
-- Pas de comptes : chaque appareil reçoit une identité anonyme. Il faut le code d'une partie
-- pour la lire, et seul·e l'hôte·sse (ou l'appareil qui l'a créée) peut la piloter.
--
-- Deux familles de tables, pour des raisons historiques :
-- - rooms, players, answers : Esprit commun et Qui de nous ?, le jeu de cartes d'origine
--   (deux réponses en texte, score par personne, reprise de sa place sur un autre appareil) ;
-- - board_rooms, board_players, board_answers : le plateau (avec la TV), et Culture G, Mime,
--   Cite 5 et Imposteur. Ces quatre jeux sont nés comme cases du plateau : joués seuls, ils
--   réutilisent sa mécanique (choix de réponse, chrono et résultat d'épreuve, vote, positions
--   comme score, chaque personne étant sa propre équipe).
-- Les six jeux seuls se jouent pareil sur les téléphones, mais pas dans les mêmes tables.

-- ============================================================================================
-- Partagé
-- ============================================================================================

-- Codes de partie faux, toutes tables confondues.
create table wrong_codes (
  user_id uuid not null,
  created_at timestamptz not null default now()
);

create index wrong_codes_user_idx on wrong_codes (user_id, created_at);

alter table wrong_codes enable row level security;

-- La base tire le code : impossible de choisir celui d'une autre partie.
create or replace function random_room_code() returns text
language sql volatile set search_path = public as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 24)::int, 1), '')
  from generate_series(1, 4);
$$;

-- Les codes faux sont comptés, pour empêcher de tous les essayer.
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

create or replace function server_now() returns timestamptz language sql stable as $$ select now() $$;

-- ============================================================================================
-- Esprit commun et Qui de nous ?
-- ============================================================================================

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
  -- Dernière carte dont les points sont comptés : verrou d'apply_scores.
  scored_round int not null default 0,
  host_player_id uuid,
  -- Appareil qui a créé la partie.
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

-- Appareils qui ont saisi le code d'une partie.
create table room_members (
  room_id uuid not null references rooms (id) on delete cascade,
  user_id uuid not null,
  primary key (room_id, user_id)
);

-- Les contraintes d'unicité commencent par room_id : elles servent aussi d'index de lecture.
create index rooms_tv_user_idx on rooms (tv_user_id, created_at);

alter table rooms enable row level security;
alter table players enable row level security;
alter table answers enable row level security;
alter table room_members enable row level security;

-- Fonctions utilisées par les règles d'accès. « security definer » : elles lisent les
-- tables sans repasser par ces mêmes règles (sinon, récursion infinie).
create or replace function is_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from room_members where room_id = p_room_id and user_id = auth.uid()
  );
$$;

-- L'appareil qui a créé la partie et l'hôte·sse la pilotent.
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

-- Connaître le code donne accès à la partie. Renvoie null si la partie n'existe pas.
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

-- Reprendre sa place depuis un autre appareil : demande, puis accord de l'hôte·sse.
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

-- Lecture : uniquement les parties dont on a saisi le code.
create policy "rooms read" on rooms for select to authenticated using (is_member(id));
create policy "players read" on players for select to authenticated using (is_member(room_id));
create policy "answers read" on answers for select to authenticated using (is_member(room_id));

create policy "rooms update" on rooms for update to authenticated using (can_control(id));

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

-- ============================================================================================
-- Plateau et jeux seuls
-- ============================================================================================

create table board_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  -- « board » : le plateau, avec la TV. Sinon, un jeu seul : sans dé ni Coup du sort, chacun
  -- pour soi, sur une sélection de cartes (deck), et positions sert de score.
  game text not null default 'board' check (game in ('board', 'quiz', 'mime', 'list', 'impostor')),
  -- « vote » : la table choisit entre deux cartes Coup du sort.
  -- « streak » : une équipe a gagné plusieurs jeux de suite et déplace des cadeaux.
  -- « challenge » : Mime, Cite 5 ou Imposteur en cours (chrono, puis résultat donné par l'hôte·sse).
  status text not null default 'lobby' check (
    status in ('lobby', 'rolling', 'landed', 'answering', 'grouping', 'reveal', 'vote', 'fate', 'streak', 'challenge', 'ended')
  ),
  board_size int not null check (board_size between 10 and 100),
  -- Chacun pour soi : au lancement, chaque personne devient sa propre équipe (dans l'ordre d'inscription).
  solo boolean not null default false,
  -- Vrais cadeaux : les cartes Coup du sort les font circuler ; sans eux, elles déplacent les pions.
  gifts boolean not null default false,
  -- Types de cases retirés du plateau par l'hôte·sse ; il en reste toujours au moins un.
  excluded_kinds text[] not null default '{}' check (
    excluded_kinds <@ array['quiz', 'common', 'who', 'fate', 'mime', 'list', 'impostor']
    and cardinality(excluded_kinds) < 7
  ),
  -- Nombre de tours de chaque équipe avant la fin d'une partie sur le plateau.
  rounds int not null default 8 check (rounds between 1 and 30),
  -- Cartes d'un jeu seul, dans l'ordre de jeu (vide sur le plateau).
  deck text[] not null default '{}',
  -- Cases gagnées par chaque équipe (index = équipe - 1) : la place du pion est le score.
  positions int[] not null default '{}',
  -- Jeux gagnés de suite par chaque équipe, comptés seulement avec de vrais cadeaux.
  streaks int[] not null default '{}',
  -- Lancers depuis le dernier Coup du sort : la hotte déborde quand elle est pleine.
  sack int not null default 0,
  -- Personnes dont le cadeau vient de changer : affichées jusqu'à la suite du tour.
  gift_moves uuid[] not null default '{}',
  -- Numéro du tour en cours, toutes équipes confondues.
  turn int not null default 0,
  active_team int,
  -- Face du dé : le jeu du tour (tiré dans le sac de jeux par le téléphone qui lance).
  die int check (die between 1 and 6),
  question_id text check (char_length(question_id) <= 40),
  fate_card text check (char_length(fate_card) <= 40),
  -- Mime : équipe qui a trouvé (0 : personne). Cite 5 : bonnes réponses. Imposteur : 1 si démasqué.
  challenge_result int,
  -- Numéro de la carte en cours, pour rattacher les réponses.
  round int not null default 0,
  timer_seconds int not null default 30 check (timer_seconds between 10 and 300),
  round_ends_at timestamptz,
  merges jsonb not null default '{}'::jsonb,
  rejected text[] not null default '{}',
  host_player_id uuid,
  tv_user_id uuid,
  created_at timestamptz not null default now(),
  constraint board_rooms_challenge_result_check check (challenge_result between 0 and 20),
  constraint board_rooms_solo check (game = 'board' or solo),
  constraint board_rooms_size check (
    coalesce(array_length(positions, 1), 0) <= 20
    and octet_length(deck::text) <= 10000
    and octet_length(merges::text) <= 50000
    and octet_length(rejected::text) <= 50000
  )
);

create table board_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references board_rooms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  user_id uuid,
  team int,
  -- Numéro collé sur le cadeau que la personne a en main.
  gift int not null,
  -- Carte choisie dans le vote en cours.
  vote int check (vote in (0, 1)),
  created_at timestamptz not null default now(),
  constraint board_players_team_check check (team between 1 and 20),
  unique (room_id, name),
  unique (room_id, user_id),
  -- Vérifié en fin d'instruction : un échange en une seule requête reste possible.
  constraint board_players_gift unique (room_id, gift) deferrable initially immediate
);

create table board_answers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references board_rooms (id) on delete cascade,
  round int not null,
  team int not null,
  player_id uuid not null references board_players (id) on delete cascade,
  -- Vote individuel (Imposteur) ; les autres réponses : une par équipe, après concertation.
  per_player boolean not null default false,
  choice int check (choice between 0 and 3),
  most text not null default '' check (char_length(most) <= 60),
  least text not null default '' check (char_length(least) <= 60),
  -- Imposteur : la personne soupçonnée.
  suspect uuid references board_players (id) on delete cascade,
  -- Heure du serveur : départage les équipes les plus rapides.
  created_at timestamptz not null default now()
);

create table board_room_members (
  room_id uuid not null references board_rooms (id) on delete cascade,
  user_id uuid not null,
  primary key (room_id, user_id)
);

create unique index board_answers_one_per_team on board_answers (room_id, round, team) where not per_player;
create unique index board_answers_one_per_player on board_answers (room_id, round, player_id);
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

-- L'équipe dont c'est le tour lance le dé et tire sa carte ; l'hôte·sse peut le faire à sa place.
create or replace function board_can_play_turn(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select board_can_control(p_room_id) or exists (
    select 1 from board_players p join board_rooms r on r.id = p.room_id
    where p.room_id = p_room_id and p.user_id = auth.uid() and p.team = r.active_team
  );
$$;

-- Coup du sort : l'équipe qui a tiré la carte l'applique, seulement pendant la carte.
create or replace function board_can_apply_fate(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select board_can_control(p_room_id) or (
    board_can_play_turn(p_room_id)
    and exists (select 1 from board_rooms where id = p_room_id and status = 'fate')
  );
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
  if (select count(*) from board_players where room_id = p_room_id) >= 20 then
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

-- Les équipes choisies peuvent laisser un trou (1 et 3) : elles sont renumérotées 1..n.
-- Jeu seul : chacun pour soi, et la première carte arrive sans lancer de dé (status landed).
create or replace function board_start_game(p_room_id uuid, p_rounds int) returns void
language plpgsql security definer set search_path = public as $$
declare
  room board_rooms;
  total int;
  placed int;
  team_count int;
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into room from board_rooms where id = p_room_id and status = 'lobby';
  if not found then
    return;
  end if;
  select count(*), count(team), count(distinct team)
  into total, placed, team_count
  from board_players where room_id = p_room_id;

  if room.solo then
    if total < 2 then
      raise exception 'Il faut au moins 2 joueur·euse·s.' using errcode = 'GA001';
    end if;
    if room.game = 'board' and total > 10 then
      raise exception 'Chacun pour soi : 10 joueur·euse·s au plus.' using errcode = 'GA001';
    end if;
    if room.game <> 'board' and coalesce(cardinality(room.deck), 0) = 0 then
      raise exception 'Choisissez au moins une carte.' using errcode = 'GA001';
    end if;
    update board_players p set team = ranked.new_team
    from (
      select id, row_number() over (order by created_at)::int as new_team
      from board_players where room_id = p_room_id
    ) ranked
    where p.id = ranked.id;
    team_count := total;
  else
    if placed < total then
      raise exception 'Chaque joueur·euse doit choisir une équipe.' using errcode = 'GA001';
    end if;
    if team_count < 2 then
      raise exception 'Il faut au moins 2 équipes.' using errcode = 'GA001';
    end if;
    if team_count > 10 then
      raise exception 'En équipes : 10 équipes au plus.' using errcode = 'GA001';
    end if;
    update board_players p set team = ranked.new_team
    from (
      select id, dense_rank() over (order by team)::int as new_team
      from board_players where room_id = p_room_id
    ) ranked
    where p.id = ranked.id and p.team <> ranked.new_team;
  end if;

  update board_players set vote = null where room_id = p_room_id and vote is not null;
  update board_rooms
  set status = case when game = 'board' then 'rolling' else 'landed' end,
      rounds = p_rounds, positions = array_fill(0, array[team_count]),
      streaks = array_fill(0, array[team_count]), sack = 0,
      turn = 1, active_team = 1, die = null, question_id = null, fate_card = null
  where id = p_room_id and status = 'lobby';
end;
$$;

-- Le dé choisit le jeu du tour sans déplacer le pion. Le téléphone qui lance tire le jeu dans
-- le sac de jeux (src/lib/boardRules.ts, nextGame) et envoie la face. p_expected_turn évite
-- un double lancer.
create or replace function board_roll(p_room_id uuid, p_expected_turn int, p_die int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  if p_die not between 1 and 6 then
    raise exception 'Dé invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = p_die
  where id = p_room_id and status = 'rolling' and turn = p_expected_turn;
end;
$$;

-- Carte « Rennes en forme » (roll-again dans src/data/board.ts) : relancer le dé, donc jouer un
-- autre jeu. Seule cette carte le permet : sinon, relancer servirait à échapper à une carte.
create or replace function board_roll_again(p_room_id uuid, p_expected_turn int, p_die int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de lancer le dé.' using errcode = 'GA001';
  end if;
  if p_die not between 1 and 6 then
    raise exception 'Dé invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'landed', die = p_die, fate_card = null
  where id = p_room_id and status = 'fate' and fate_card = 'roll-again' and turn = p_expected_turn;
end;
$$;

-- L'heure de fin vient du serveur pour que tous les appareils partagent le même timer.
create or replace function board_start_question(p_room_id uuid, p_expected_round int, p_question_id text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_play_turn(p_room_id) then
    raise exception 'Ce n''est pas à votre équipe de tirer la carte.' using errcode = 'GA001';
  end if;
  if char_length(p_question_id) > 40 then
    raise exception 'Carte invalide.' using errcode = 'GA001';
  end if;
  update board_rooms
  set status = 'answering', round = round + 1, question_id = p_question_id,
      merges = '{}'::jsonb, rejected = '{}',
      round_ends_at = now() + make_interval(secs => timer_seconds)
  where id = p_room_id and round = p_expected_round and status = 'landed';
end;
$$;

-- Même principe que board_start_question, avec la durée de l'épreuve. Pas de réponses à
-- enregistrer, sauf les votes de l'Imposteur.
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

-- Une valeur par équipe, jamais négative ; null : rien à changer.
create or replace function board_check_moves(p_room_id uuid, p_positions int[], p_streaks int[]) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  team_count int := (select cardinality(positions) from board_rooms where id = p_room_id);
begin
  if cardinality(p_positions) <> team_count or 0 > any (p_positions) then
    raise exception 'Positions invalides.' using errcode = 'GA001';
  end if;
  if cardinality(p_streaks) <> team_count or 0 > any (p_streaks) then
    raise exception 'Séries invalides.' using errcode = 'GA001';
  end if;
end;
$$;

-- Fin du tour, une fois les pions et les cadeaux déplacés. Jeu seul : la carte suivante arrive
-- directement, et la partie s'arrête après la dernière.
create or replace function board_pass_turn(p_room_id uuid) returns void
language sql security definer set search_path = public as $$
  update board_rooms
  set turn = turn + 1,
      active_team = turn % array_length(positions, 1) + 1,
      status = case
        when game = 'board' then
          case when turn >= rounds * array_length(positions, 1) then 'ended' else 'rolling' end
        else
          case when round >= cardinality(deck) then 'ended' else 'landed' end
      end,
      die = null, question_id = null, fate_card = null, round_ends_at = null
  where id = p_room_id;
$$;

-- Jeux à gagner de suite pour déplacer des cadeaux : un de plus à partir de 4 pions, qui peuvent
-- tous y arriver (streakTarget dans src/data/board.ts).
create or replace function board_streak_target(p_teams int) returns int
language sql immutable set search_path = public as $$
  select case when p_teams >= 4 then 4 else 3 end;
$$;

-- Les pions avancent et le tour passe en une seule opération : un double clic ne compte jamais
-- deux fois les cases gagnées. p_positions, p_streaks : nouvelles valeurs (null pour ne rien
-- changer). Le tour attend si une équipe a gagné assez de jeux de suite
-- (board_streak_target) : elle déplace d'abord des cadeaux (board_use_streak).
create or replace function board_next_turn(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_streaks int[] default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  is_host boolean := board_can_control(p_room_id);
  new_streaks int[];
begin
  if not (is_host or board_can_apply_fate(p_room_id)) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform board_check_moves(p_room_id, p_positions, p_streaks);
  update board_rooms
  set positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks),
      sack = case when status = 'reveal' then sack + 1 else sack end, gift_moves = '{}'
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'vote', 'ended')
    -- Série à jouer : le tour ne passe pas avant ; série jouée : le résultat a été vu.
    and (status <> 'streak' or gift_moves <> '{}')
    and (is_host or status = 'fate')
  returning streaks into new_streaks;
  if not found then
    return;
  end if;
  if board_streak_target(cardinality(new_streaks)) <= any (new_streaks) then
    update board_rooms set status = 'streak', round_ends_at = null where id = p_room_id;
  else
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

-- Un Coup du sort sort avant la fin du tour : case, carambolage, hotte pleine ou résultat du vote
-- (p_positions null : les pions ont déjà avancé). Le téléphone de l'hôte·sse choisit la carte
-- (src/lib/boardRules.ts, nextFate). La hotte se vide.
create or replace function board_land_on_fate(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_card text, p_streaks int[] default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if char_length(p_card) > 40 then
    raise exception 'Carte invalide.' using errcode = 'GA001';
  end if;
  perform board_check_moves(p_room_id, p_positions, p_streaks);
  update board_rooms
  set status = 'fate', fate_card = p_card, sack = 0, gift_moves = '{}',
      positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and status in ('reveal', 'vote') and turn = p_expected_turn and game = 'board';
  if found then
    -- Effacés maintenant : au vote suivant, aucun écran ne voit d'anciens votes.
    update board_players set vote = null where room_id = p_room_id and vote is not null;
  end if;
end;
$$;

-- Les pions avancent, puis toute la table vote entre deux cartes, les mêmes sur chaque écran
-- (src/lib/boardRules.ts, voteCards). board_land_on_fate joue la carte choisie.
create or replace function board_start_vote(
  p_room_id uuid, p_expected_turn int, p_positions int[], p_streaks int[]
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  perform board_check_moves(p_room_id, p_positions, p_streaks);
  update board_rooms
  set status = 'vote', round_ends_at = null,
      positions = coalesce(p_positions, positions), streaks = coalesce(p_streaks, streaks)
  where id = p_room_id and status = 'reveal' and turn = p_expected_turn and game = 'board';
end;
$$;

create or replace function board_vote_card(p_room_id uuid, p_choice int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from board_rooms where id = p_room_id and status = 'vote') then
    raise exception 'Le vote est terminé.' using errcode = 'GA001';
  end if;
  update board_players set vote = p_choice
  where room_id = p_room_id and user_id = auth.uid() and vote is null;
end;
$$;

-- Échange, rotation ou vol de cadeaux en une seule instruction : jamais deux fois le même numéro.
create or replace function board_move_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if cardinality(p_players) <> cardinality(p_gifts) then
    raise exception 'Échange de cadeaux invalide.' using errcode = 'GA001';
  end if;
  update board_players p set gift = g.gift
  from unnest(p_players, p_gifts) as g(id, gift)
  where p.id = g.id and p.room_id = p_room_id;
end;
$$;

create or replace function board_set_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_apply_fate(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  -- Une seule fois par carte, même si l'hôte·sse et l'équipe valident ensemble. Le résultat
  -- reste affiché jusqu'à board_next_turn.
  update board_rooms set gift_moves = p_players
  where id = p_room_id and status = 'fate' and gift_moves = '{}';
  if found then
    perform board_move_gifts(p_room_id, p_players, p_gifts);
  end if;
end;
$$;

-- L'équipe qui a gagné assez de jeux de suite (ou l'hôte·sse à sa place) déplace des cadeaux, ou aucun,
-- et sa série repart de zéro. Une équipe à la fois. Le résultat reste affiché jusqu'à
-- board_next_turn ; sans échange, le tour continue aussitôt.
create or replace function board_use_streak(
  p_room_id uuid, p_expected_turn int, p_team int, p_players uuid[], p_gifts int[]
) returns void
language plpgsql security definer set search_path = public as $$
declare
  room board_rooms;
  target int;
begin
  if not (board_can_control(p_room_id) or exists (
    select 1 from board_players
    where room_id = p_room_id and user_id = auth.uid() and team = p_team
  )) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  -- Verrou : deux téléphones de l'équipe ne jouent pas la même série deux fois.
  select * into room from board_rooms
  where id = p_room_id and status = 'streak' and turn = p_expected_turn and gift_moves = '{}'
  for update;
  if not found then
    return;
  end if;
  target := board_streak_target(cardinality(room.streaks));
  if p_team is distinct from (
    select min(i) from generate_subscripts(room.streaks, 1) as i where room.streaks[i] >= target
  ) then
    return;
  end if;
  perform board_move_gifts(p_room_id, p_players, p_gifts);
  room.streaks[p_team] := 0;
  update board_rooms set streaks = room.streaks, gift_moves = p_players where id = p_room_id;
  if cardinality(p_players) = 0 and not target <= any (room.streaks) then
    perform board_pass_turn(p_room_id);
  end if;
end;
$$;

-- Rejouer avec les mêmes joueur·euse·s : retour au salon d'attente, équipes gardées (modifiables),
-- pions remis à zéro, cadeaux laissés chez qui les a en main. p_deck : nouveau paquet d'un jeu seul.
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

-- Jeux seuls, sans TV pour donner le rôle : chaque joueur·euse peut reprendre celui d'un·e
-- hôte·sse absent·e (proposé par le téléphone après 30 secondes). Le plateau garde la TV.
create or replace function board_take_host(p_room_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update board_rooms r set host_player_id = p.id
  from board_players p
  where r.id = p_room_id and r.game <> 'board'
    and p.room_id = r.id and p.user_id = auth.uid();
  if not found then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
end;
$$;

create policy "board rooms read" on board_rooms for select to authenticated using (board_is_member(id));
create policy "board players read" on board_players for select to authenticated using (board_is_member(room_id));
create policy "board answers read" on board_answers for select to authenticated using (board_is_member(room_id));

create policy "board rooms update" on board_rooms for update to authenticated using (board_can_control(id));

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
  and not board_answers.per_player
);

-- Imposteur : chacun·e vote pendant la discussion, une fois, jamais pour soi-même.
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

-- ============================================================================================
-- Droits
-- ============================================================================================

-- Supabase donne tous les droits par défaut : on retire tout, puis on rend le strict nécessaire.
-- Les tables *_members et wrong_codes ne sont accessibles qu'à travers les fonctions ; les scores,
-- les équipes, les pions et les cartes Coup du sort ne changent qu'à travers elles aussi.
revoke all on
  rooms, players, answers, room_members, wrong_codes,
  board_rooms, board_players, board_answers, board_room_members
from public, anon, authenticated;

grant select on rooms, players, answers, board_rooms, board_players, board_answers to authenticated;
grant update (status, deck, timer_seconds, merges, rejected, host_player_id) on rooms to authenticated;
grant insert (room_id, round, player_id, most, least) on answers to authenticated;
grant update (
  status, deck, timer_seconds, merges, rejected, host_player_id,
  solo, gifts, excluded_kinds, rounds, challenge_result
) on board_rooms to authenticated;
grant insert (room_id, round, team, player_id, per_player, choice, most, least, suspect)
on board_answers to authenticated;

-- Appelées seulement par les autres fonctions.
revoke execute on function
  random_room_code(), check_wrong_codes(), board_can_play_turn(uuid), board_can_apply_fate(uuid),
  board_check_moves(uuid, int[], int[]), board_streak_target(int), board_pass_turn(uuid), board_move_gifts(uuid, uuid[], int[])
from public, anon, authenticated;

revoke execute on function
  is_member(uuid), can_control(uuid), create_room(text, text[]), enter_room(text), join_room(uuid, text),
  request_claim(uuid), answer_claim(uuid, boolean), start_round(uuid, int),
  apply_scores(uuid, int, jsonb), restart_game(uuid, text[]), take_host(uuid),
  board_is_member(uuid), board_can_control(uuid), board_create_room(int, text), board_enter_room(text),
  board_join_room(uuid, text), board_choose_team(uuid, int), board_start_game(uuid, int),
  board_roll(uuid, int, int), board_roll_again(uuid, int, int), board_start_question(uuid, int, text),
  board_start_challenge(uuid, int, text, int), board_next_turn(uuid, int, int[], int[]),
  board_land_on_fate(uuid, int, int[], text, int[]), board_set_gifts(uuid, uuid[], int[]),
  board_use_streak(uuid, int, int, uuid[], int[]), board_start_vote(uuid, int, int[], int[]),
  board_vote_card(uuid, int),
  board_restart_game(uuid, text[]), board_take_host(uuid)
from public, anon;
grant execute on function
  is_member(uuid), can_control(uuid), create_room(text, text[]), enter_room(text), join_room(uuid, text),
  request_claim(uuid), answer_claim(uuid, boolean), start_round(uuid, int),
  apply_scores(uuid, int, jsonb), restart_game(uuid, text[]), take_host(uuid),
  board_is_member(uuid), board_can_control(uuid), board_create_room(int, text), board_enter_room(text),
  board_join_room(uuid, text), board_choose_team(uuid, int), board_start_game(uuid, int),
  board_roll(uuid, int, int), board_roll_again(uuid, int, int), board_start_question(uuid, int, text),
  board_start_challenge(uuid, int, text, int), board_next_turn(uuid, int, int[], int[]),
  board_land_on_fate(uuid, int, int[], text, int[]), board_set_gifts(uuid, uuid[], int[]),
  board_use_streak(uuid, int, int, uuid[], int[]), board_start_vote(uuid, int, int[], int[]),
  board_vote_card(uuid, int),
  board_restart_game(uuid, text[]), board_take_host(uuid)
to authenticated;
grant execute on function server_now() to anon, authenticated;

alter publication supabase_realtime add table
  rooms, players, answers, board_rooms, board_players, board_answers;

-- Nettoyage : chaque lundi (4 h UTC), suppression des parties de plus de 7 jours
-- et des identités anonymes de plus de 30 jours.
create extension if not exists pg_cron with schema pg_catalog;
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
