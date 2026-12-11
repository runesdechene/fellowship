-- POURQUOI : L'explorateur (agent, 11/12/2026) propose chaque jour deux festivals, les éditions 2027
-- des festivals connus d'abord, puis des festivals absents. Rien n'est en ligne avant qu'Uriel valide :
-- les fiches attendent dans une table à part, et non dans `events` avec un statut, pour qu'aucune
-- RPC SECURITY DEFINER qui lit `events` ne les montre. Un refus reste en mémoire : l'agent ne
-- repropose pas le même festival.

CREATE TABLE public.festival_propositions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fiche jsonb NOT NULL, -- les colonnes de `events` à créer, sous leurs noms
  sources text[] NOT NULL CHECK (cardinality(sources) > 0), -- les pages où l'agent a lu la fiche
  refusee_le timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.festival_propositions ENABLE ROW LEVEL SECURITY;
-- L'agent écrit par la clé de service ; seul l'admin lit, refuse ou corrige.
CREATE POLICY festival_propositions_admin ON public.festival_propositions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Valider : la fiche devient un festival, sans créateur (pas de notification « un ami a ajouté »),
-- et quitte la table. Une édition suivante prévient ceux de l'édition d'avant (trigger on_new_edition).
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
  IF NOT is_admin() THEN RAISE EXCEPTION 'Réservé aux administrateurs'; END IF;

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

REVOKE ALL ON FUNCTION public.valider_festival(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.valider_festival(uuid) TO authenticated;
