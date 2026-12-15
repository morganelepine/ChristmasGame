-- Supprime chaque lundi (4 h UTC) les parties de plus de 7 jours ; joueur·euse·s et réponses suivent (on delete cascade).
-- Nécessite l'extension pg_cron : cette ligne l'active, ou Dashboard > Integrations > Cron.
create extension if not exists pg_cron with schema pg_catalog;

-- Ré-exécutable : un job du même nom est remplacé.
select cron.schedule(
  'delete-old-rooms',
  '0 4 * * 1',
  $$ delete from public.rooms where created_at < now() - interval '7 days' $$
);
