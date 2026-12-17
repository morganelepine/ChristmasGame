-- Case Mime : une équipe mime, les autres devinent, l'hôte·sse désigne qui a trouvé.
begin;

alter table board_rooms drop constraint board_rooms_status_check;
alter table board_rooms add constraint board_rooms_status_check check (
  status in ('lobby', 'rolling', 'landed', 'answering', 'grouping', 'reveal', 'fate', 'mime', 'ended')
);

-- Même principe que board_start_question : heure de fin donnée par le serveur, round
-- incrémenté une seule fois même en cas de double clic. Pas de réponses à enregistrer.
create or replace function board_start_mime(
  p_room_id uuid, p_expected_round int, p_question_id text, p_seconds int
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_control(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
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

revoke execute on function board_start_mime(uuid, int, text, int) from public, anon;
grant execute on function board_start_mime(uuid, int, text, int) to authenticated;

commit;
