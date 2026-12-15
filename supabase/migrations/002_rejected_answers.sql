-- Permet à l'hôte·sse de refuser les réponses hors sujet (0 point, ignorées dans le décompte).
alter table rooms add column if not exists rejected text[] not null default '{}';

create or replace function start_round(p_room_id uuid, p_expected_round int) returns void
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
