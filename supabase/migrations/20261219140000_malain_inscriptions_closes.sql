-- POURQUOI — la Foire des Sorcières de Mâlain 2027 annonçait une clôture au 30/12/2026, alors que le
-- site de l'organisateur dit les inscriptions closes (confirmé par Uriel, 19/12/2026). La date exacte
-- n'est publiée nulle part : 18/12/2026 est approchée, la veille du constat, pour que la fiche
-- affiche « Clôturé » (sans date, elle garderait le bouton « Candidater »).

-- Une correction de données ne prévient personne (cf. 20261215090000_pays_trolls_arbor.sql).
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events SET registration_deadline = '2026-12-18',
  registration_note = 'Inscriptions artisans closes pour 2027, résultats d''ici le 31 janvier. Date de clôture approchée.'
 WHERE left(id::text, 8) = '4d3e64db' AND registration_deadline = '2026-12-30' AND registration_note IS NULL;

ALTER TABLE events ENABLE TRIGGER on_event_updated;
