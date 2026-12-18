-- Résultat d'un mime (équipe qui a trouvé, 0 si personne) ou d'un Cite 5 (bonnes réponses),
-- affiché sur la TV avant d'avancer les pions, comme les réponses aux questions.
alter table board_rooms add column challenge_result int check (challenge_result between 0 and 8);
grant update (challenge_result) on board_rooms to authenticated;
