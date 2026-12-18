-- Les vrais cadeaux deviennent une option : sans eux, les cartes Coup du sort qui
-- échangent ou gèlent des cadeaux ne sont plus tirées.
alter table board_rooms add column if not exists gifts boolean not null default false;

grant update (gifts) on board_rooms to authenticated;
