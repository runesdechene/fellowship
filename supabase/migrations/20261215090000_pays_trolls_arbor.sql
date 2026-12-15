-- POURQUOI — deux fiches étrangères étaient marquées France : le formulaire de création n'envoie
-- pas le pays, la base posait 'FR' par défaut. Trolls et Légendes (Mons) est en Belgique, province
-- de Hainaut ; Arbor Pagan Fest 2027 (Fribourg) en Suisse, comme son édition 2026. Décision
-- d'Uriel du 15/12/2026 (note de LOWE, fiches à compléter, lot 1). La cause est corrigée dans
-- CreateEvent.tsx : une édition suivante reprend le pays de la précédente.

-- Une correction de données ne prévient personne : notify_event_updated écrirait « fiche
-- modifiée » aux 17 participants de Trolls et Légendes, le département changeant.
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events SET country = 'BE', department = 'Hainaut'
WHERE id = '4c83e069-5502-4ded-8bca-125b8d15e70a';

UPDATE events SET country = 'CH'
WHERE id = 'd1d86b7a-d76a-45af-a5da-3fbc0ac438af';

ALTER TABLE events ENABLE TRIGGER on_event_updated;
