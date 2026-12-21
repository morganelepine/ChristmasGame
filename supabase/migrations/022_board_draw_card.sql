-- Sur le plateau, l'équipe qui a lancé le dé tire elle-même sa carte, quel que soit le mini-jeu
-- (comme pour Coup du sort) : la table a le temps de voir la case et d'expliquer le jeu.
-- L'hôte·sse peut toujours le faire à sa place.
begin;

create or replace function board_can_play_turn(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select board_can_control(p_room_id) or exists (
    select 1 from board_players p join board_rooms r on r.id = p.room_id
    where p.room_id = p_room_id and p.user_id = auth.uid() and p.team = r.active_team
  );
$$;

-- Appelée seulement par les fonctions ci-dessous.
revoke execute on function board_can_play_turn(uuid) from public, anon, authenticated;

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

create or replace function board_start_mime(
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
  set status = 'mime', round = round + 1, question_id = p_question_id,
      round_ends_at = now() + make_interval(secs => p_seconds)
  where id = p_room_id and round = p_expected_round and status = 'landed';
end;
$$;

commit;
