-- POURQUOI : « Bonjour, » sonnait froid dans l'e-mail au comptable (Uriel, 01/12/2026). L'enseigne écrit
-- sa propre introduction, la même d'un mois sur l'autre ; vide, « Bonjour, ». Écrite par la fonction
-- reporting-recap seule, qui contrôle le propriétaire : aucun droit d'écriture ouvert à l'écran.
alter table public.reporting_entreprises
  add column recap_intro text check (length(recap_intro) between 1 and 2000);
