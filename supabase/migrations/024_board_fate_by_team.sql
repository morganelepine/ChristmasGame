-- Coup du sort : l'équipe qui a tiré la carte l'applique elle-même (équipe visée, cadeaux
-- échangés ou gelés), comme elle tire la carte. L'hôte·sse peut toujours le faire à sa place.
-- Hors de l'hôte·sse, ces actions ne sont permises que pendant la carte (status 'fate').
begin;

create or replace function board_can_apply_fate(p_room_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select board_can_control(p_room_id) or (
    board_can_play_turn(p_room_id)
    and exists (select 1 from board_rooms where id = p_room_id and status = 'fate')
  );
$$;

revoke execute on function board_can_apply_fate(uuid) from public, anon, authenticated;

create or replace function board_next_turn(p_room_id uuid, p_expected_turn int, p_positions int[]) returns void
language plpgsql security definer set search_path = public as $$
declare
  is_host boolean := board_can_control(p_room_id);
begin
  if not (is_host or board_can_apply_fate(p_room_id)) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if p_positions is not null and (
    cardinality(p_positions) <> (select cardinality(positions) from board_rooms where id = p_room_id)
    or exists (select 1 from unnest(p_positions) as position where position < 0)
  ) then
    raise exception 'Positions invalides.' using errcode = 'GA001';
  end if;
  update board_rooms
  set positions = coalesce(p_positions, positions),
      turn = turn + 1,
      active_team = turn % array_length(positions, 1) + 1,
      status = case
        when game = 'board' then
          case when turn >= rounds * array_length(positions, 1) then 'ended' else 'rolling' end
        else
          case when round >= cardinality(deck) then 'ended' else 'landed' end
      end,
      die = null, question_id = null, fate_card = null, round_ends_at = null
  where id = p_room_id and turn = p_expected_turn and status not in ('lobby', 'ended')
    and (is_host or status = 'fate');
end;
$$;

create or replace function board_set_gifts(p_room_id uuid, p_players uuid[], p_gifts int[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_apply_fate(p_room_id) then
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

-- Remplace la mise à jour directe de frozen_until, réservée à l'hôte·sse par la policy.
create or replace function board_freeze_gift(p_room_id uuid, p_player_id uuid, p_until int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not board_can_apply_fate(p_room_id) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if p_until not between 0 and (select turn + 100 from board_rooms where id = p_room_id) then
    raise exception 'Durée invalide.' using errcode = 'GA001';
  end if;
  update board_players set frozen_until = p_until
  where id = p_player_id and room_id = p_room_id;
end;
$$;

revoke execute on function board_freeze_gift(uuid, uuid, int) from public, anon;
grant execute on function board_freeze_gift(uuid, uuid, int) to authenticated;

commit;
