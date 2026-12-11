-- POURQUOI : Uriel valide les festivals de L'explorateur dans la conversation, pas sur une page
-- (11/12/2026). C'est l'agent qui publie après son « oui », par la clé de service : la fonction
-- l'accepte, en plus de l'admin connecté. Définition live recopiée, seule la garde change.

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
    geo_precision, previous_edition_id)
  SELECT name, description, image_url, city, department, coalesce(country, 'FR'), address, start_date,
    end_date, registration_deadline, registration_url, external_url, contact_email, registration_note,
    coalesce(tags, '{}'), edition, opening_hours, expected_attendance, stand_size, stand_price, latitude,
    longitude, geo_precision, previous_edition_id
  FROM jsonb_populate_record(NULL::events, v_fiche)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.valider_festival(uuid) TO service_role;
