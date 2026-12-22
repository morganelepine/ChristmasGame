-- Sur le plateau, « Qui de nous ? » se joue comme les autres questions : une seule réponse par
-- équipe, après concertation. per_player reste pour les anciennes parties, mais doit valoir false :
-- l'index board_answers_one_per_team (where not per_player) limite donc toutes les nouvelles
-- réponses à une par équipe, sans toucher aux anciens votes individuels.
begin;

drop policy if exists "board answers insert while answering" on board_answers;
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

commit;
