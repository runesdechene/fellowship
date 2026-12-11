-- POURQUOI : un festival publié par L'explorateur n'avait pas d'auteur, et son historique affichait
-- « ajouté par un compte supprimé » (Uriel, 11/12/2026). Il est désormais ajouté par l'enseigne
-- Fellowship. Définition live recopiée, seul created_by_actor s'ajoute ; les deux premiers festivals
-- de l'explorateur sont rattrapés.

CREATE OR REPLACE FUNCTION public.valider_festival(p_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_fiche jsonb;
  v_id uuid;
BEGIN
  IF NOT (is_admin() OR auth.role() = 'service_role') THEN RAISE EXCEPTION 'Réservé aux administrateurs'; END IF;

  DELETE FROM festival_propositions WHERE id = p_id AND refusee_le IS NULL RETURNING fiche INTO v_fiche;
  IF v_fiche IS NULL THEN RAISE EXCEPTION 'Proposition introuvable ou déjà refusée'; END IF;

  INSERT INTO events (name, description, image_url, city, department, country, address, start_date,
    end_date, registration_deadline, registration_url, external_url, contact_email, registration_note,
    tags, edition, opening_hours, expected_attendance, stand_size, stand_price, latitude, longitude,
    geo_precision, previous_edition_id, created_by_actor)
  SELECT name, description, image_url, city, department, coalesce(country, 'FR'), address, start_date,
    end_date, registration_deadline, registration_url, external_url, contact_email, registration_note,
    coalesce(tags, '{}'), edition, opening_hours, expected_attendance, stand_size, stand_price, latitude,
    longitude, geo_precision, previous_edition_id,
    (SELECT actor_id FROM entities WHERE public_slug = 'fellowship')
  FROM jsonb_populate_record(NULL::events, v_fiche)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

UPDATE events SET created_by_actor = (SELECT actor_id FROM entities WHERE public_slug = 'fellowship')
 WHERE id IN ('791c646f-1f10-4a44-9311-db576c6f5023', '5f4238b5-e2a8-4553-8452-b3733695aa9f')
   AND created_by_actor IS NULL;
