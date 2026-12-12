-- POURQUOI : send_daily_new_events reprenait à la date de la dernière notification « daily_new_events ».
-- Or chacun peut écrire ses propres notifications (notifications_owner_only, ALL) : une fausse, datée
-- dans le futur, coupait l'annonce pour tous. La fenêtre est désormais fixe : les dernières 24 heures,
-- la tâche passant chaque jour à la même heure. Définition live recopiée, seul `since` change.
CREATE OR REPLACE FUNCTION public.send_daily_new_events()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  since timestamptz := now() - interval '1 day';
  ids uuid[];
  names text[];
  sent integer;
BEGIN
  SELECT array_agg(id ORDER BY created_at, id), array_agg(name ORDER BY created_at, id)
    INTO ids, names
    FROM events
    WHERE NOT is_private AND created_at > since
      AND end_date >= (now() AT TIME ZONE 'Europe/Paris')::date;
  IF ids IS NULL THEN RETURN 0; END IF;

  INSERT INTO notifications (actor_id, type, data)
  SELECT a.id, 'daily_new_events',
    jsonb_build_object('count', cardinality(ids), 'names', to_jsonb(names[1:2]), 'event_id', ids[1])
  FROM actors a
  WHERE a.kind = 'person';
  GET DIAGNOSTICS sent = ROW_COUNT;
  RETURN sent;
END; $$;
