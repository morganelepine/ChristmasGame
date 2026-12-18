-- Cases « Qui de nous ? » : chacun·e vote, donc une réponse par personne pour ces questions.
-- Les autres questions gardent une seule réponse par équipe.
alter table board_answers add column if not exists per_player boolean not null default false;

alter table board_answers drop constraint if exists board_answers_room_id_round_team_key;
create unique index if not exists board_answers_one_per_team
  on board_answers (room_id, round, team) where not per_player;
create unique index if not exists board_answers_one_per_player
  on board_answers (room_id, round, player_id);

-- Une réponse définitive, envoyée par un·e membre de l'équipe avant la fin du timer (+3 s de marge).
-- per_player doit correspondre à la question : vrai pour « Qui de nous ? » (cartes who-…), faux sinon.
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
      and board_answers.per_player = (r.question_id like 'who-%')
  )
);

grant insert (per_player) on board_answers to authenticated;
