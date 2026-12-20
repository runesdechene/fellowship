-- POURQUOI — Kamopolis 2027 se disait clos depuis le 15/12/2026, alors que le site de l'organisateur
-- annonce toujours l'ouverture et que son formulaire reste proposé, sans date (relu le 20/12/2026 :
-- https://kamopolis.fr/stand/). La date, saisie à la création de la fiche, n'a pas de source : retirée
-- sur décision d'Uriel (20/12/2026).

-- Une correction de données ne prévient personne (cf. 20261215090000_pays_trolls_arbor.sql).
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events SET registration_deadline = NULL
 WHERE id = '8694d5a0-7589-4d7a-8314-915a8b5397c0' AND registration_deadline = '2026-12-15';

ALTER TABLE events ENABLE TRIGGER on_event_updated;
