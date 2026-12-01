-- POURQUOI : l'e-mail des versements part désormais aussi à la main, par le bouton « Envoyer » de la page
-- Récap (Uriel, 01/12/2026). Sans trace, l'envoi automatique du 11 le renverrait au comptable, et un 11
-- raté ne se rattraperait pas. On retient le dernier mois parti, à qui, et quand. Écrit par le serveur
-- seul (rôle service) : aucun droit d'écriture ouvert à l'écran.
alter table public.reporting_entreprises
  add column recap_envoye_mois date,
  add column recap_envoye_a text,
  add column recap_envoye_le timestamptz;
