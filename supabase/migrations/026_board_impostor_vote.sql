-- Imposteur : chacun·e vote sur son téléphone pour la personne qu'il ou elle soupçonne, pendant
-- la discussion (statut « mime »). Un vote par personne (index board_answers_one_per_player),
-- définitif, jamais pour soi-même. Les autres réponses gardent la règle « une par équipe ».
begin;

alter table board_answers
  add column if not exists suspect uuid references board_players (id) on delete cascade;

grant insert (suspect) on board_answers to authenticated;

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
      and r.status = 'mime'
      and r.round = board_answers.round
      and r.question_id like 'impostor-%'
  )
);

commit;
