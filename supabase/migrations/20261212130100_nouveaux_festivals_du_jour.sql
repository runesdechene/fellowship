-- POURQUOI : L'explorateur ajoute deux festivals par jour, et la cloche n'en disait qu'un nombre, le
-- mardi (Uriel, 12/12/2026). Désormais :
--  · chaque soir, UNE notification par personne nomme les festivals arrivés depuis la précédente
--    (jamais une par festival : ce volume a fait retirer notify_event_created le 11/06/2026) ;
--  · le récapitulatif du mardi quitte la cloche ; il devient un e-mail (fonction festivals-email).
-- Un festival déjà passé, ajouté pour l'historique, ne s'annonce pas.

CREATE FUNCTION public.send_daily_new_events()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  since timestamptz := COALESCE(
    (SELECT max(created_at) FROM notifications WHERE type = 'daily_new_events'),
    now() - interval '1 day');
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
REVOKE EXECUTE ON FUNCTION public.send_daily_new_events() FROM PUBLIC, anon, authenticated;

SELECT cron.unschedule('recapitulatif-du-mardi');
DROP FUNCTION public.send_weekly_new_events();
-- 17 h UTC : 18 h l'hiver, 19 h l'été, après les validations du jour.
SELECT cron.schedule('nouveaux-festivals-du-jour', '0 17 * * *', 'select public.send_daily_new_events()');

-- Appelle festivals-email, comme messages_lancer_emails (même adresse, même secret). Avec une
-- adresse, l'e-mail ne part qu'à elle : c'est le test.
CREATE FUNCTION public.festivals_lancer_email(p_test text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  fn_url text;
  fn_secret text;
BEGIN
  SELECT replace(decrypted_secret, 'send-push', 'festivals-email') INTO fn_url
    FROM vault.decrypted_secrets WHERE name = 'send_push_url';
  SELECT decrypted_secret INTO fn_secret FROM vault.decrypted_secrets WHERE name = 'push_trigger_secret';
  IF fn_url IS NULL OR fn_secret IS NULL THEN RETURN; END IF;

  PERFORM net.http_post(
    url := fn_url,
    body := jsonb_build_object('test', p_test),
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Push-Secret', fn_secret),
    timeout_milliseconds := 60000
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.festivals_lancer_email(text) FROM PUBLIC, anon, authenticated;
-- La tâche du mardi n'est pas posée ici : elle attend l'accord d'Uriel sur l'e-mail de test.
