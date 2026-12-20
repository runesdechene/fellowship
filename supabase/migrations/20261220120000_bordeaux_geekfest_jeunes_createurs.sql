-- POURQUOI — Bordeaux GeekFest 2027 clôt les candidatures des jeunes créateurs le 21/01/2027, et notre
-- fiche n'en disait rien (approuvé par Uriel, 20/12/2026). Source, relue le 20/12/2026 :
-- https://bordeauxgeekfest.com/exposer/ et son formulaire exposants (retour de l'équipe le 01/02/2027).
-- Pas de registration_deadline : la date ne vaut pas pour tous, et la fiche passerait en « Clôturé »
-- pour chaque exposant dès le 22/01. La note seule dit à qui elle s'applique.

-- Une correction de données ne prévient personne (cf. 20261215090000_pays_trolls_arbor.sql).
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events SET registration_note =
  'Jeunes créateurs (SIRET de moins de 3 ans) : candidatures jusqu''au 21 janvier 2027, réponse le 10 février. '
  'Créateurs professionnels : vise la même date, le site ne précise pas. '
  'Autres exposants : pas de date limite annoncée, retour de l''équipe le 1er février 2027.'
 WHERE id = '351466e8-ef68-4f4d-ad77-1716e3efd634' AND registration_note IS NULL AND registration_deadline IS NULL;

ALTER TABLE events ENABLE TRIGGER on_event_updated;
