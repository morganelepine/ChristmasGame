-- Ajoute l'étape « grouping » (regroupement des réponses avant les scores).
alter table rooms drop constraint rooms_status_check;
alter table rooms add constraint rooms_status_check
  check (status in ('lobby', 'answering', 'grouping', 'reveal', 'ended'));
