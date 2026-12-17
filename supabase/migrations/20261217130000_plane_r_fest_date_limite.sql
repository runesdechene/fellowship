-- POURQUOI — la date limite de candidature du Plane'R Fest 2027 valait le 01/04/2026, recopiée de
-- l'édition 2026 : la fiche affichait « Clôturé ». Uriel donne le 01/04/2027 (17/12/2026). Les
-- versions qui portent l'ancienne date suivent, pour qu'un retour à l'une d'elles ne la remette pas.

-- Une correction de données ne prévient personne (cf. 20261215090000_pays_trolls_arbor.sql).
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events SET registration_deadline = '2027-04-01'
 WHERE id = '30b12071-8adc-45c8-9d22-e856406dcd72';

ALTER TABLE events ENABLE TRIGGER on_event_updated;

UPDATE event_versions SET registration_deadline = '2027-04-01'
 WHERE event_id = '30b12071-8adc-45c8-9d22-e856406dcd72' AND registration_deadline = '2026-04-01';
