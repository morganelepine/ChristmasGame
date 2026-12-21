-- L'hôte·sse peut retirer des types de cases du plateau : on garde ceux qui sont décochés
-- (aucun par défaut), et il en reste toujours au moins un sur les 7.
alter table board_rooms add column if not exists excluded_kinds text[] not null default '{}'
  check (
    excluded_kinds <@ array['quiz', 'common', 'who', 'fate', 'mime', 'list', 'impostor']
    and cardinality(excluded_kinds) < 7
  );

grant update (excluded_kinds) on board_rooms to authenticated;
