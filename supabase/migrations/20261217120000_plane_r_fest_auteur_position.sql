-- POURQUOI — le Plane'R Fest 2027, publié le 17/12/2026 par L'explorateur, doit apparaître ajouté par
-- Runes de Chêne et non par Fellowship (Uriel, 17/12/2026). Sa position tombait en Ardèche
-- (44.27 / 4.41) : elle devient celle de Colombier-Saugnieu donnée par la BAN, comme
-- scripts/backfill-geocode.mjs. L'historique lit l'auteur dans la version d'origine (47) ; les
-- versions gardent la même position, pour qu'un retour à l'une d'elles ne la remette pas en Ardèche.

-- Une correction de données ne prévient personne (cf. 20261215090000_pays_trolls_arbor.sql).
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events
   SET created_by_actor = '558a7cf4-29d3-49ba-bba9-ffb015c97c20',
       latitude = 45.721639, longitude = 5.103058, geo_precision = 'city'
 WHERE id = '30b12071-8adc-45c8-9d22-e856406dcd72';

ALTER TABLE events ENABLE TRIGGER on_event_updated;

UPDATE event_versions SET author_entity = '558a7cf4-29d3-49ba-bba9-ffb015c97c20'
 WHERE id = 47 AND event_id = '30b12071-8adc-45c8-9d22-e856406dcd72';

UPDATE event_versions SET latitude = 45.721639, longitude = 5.103058
 WHERE event_id = '30b12071-8adc-45c8-9d22-e856406dcd72';
