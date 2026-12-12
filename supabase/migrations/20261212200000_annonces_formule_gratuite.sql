-- POURQUOI : en gratuit, l'Explorer s'arrête à 6 mois, mais la notification du soir et l'e-mail du mardi
-- nommaient aussi les festivals d'après. Ils les annoncent désormais par leur nombre, sans les nommer
-- (Uriel, 12/12/2026). Et l'e-mail résume le réseau en chiffres et en visages, plus festival par festival.

-- Pro : au moins une de ses enseignes l'est (la règle d'isPro, apps/web-v2/src/lib/plan.ts).
CREATE FUNCTION public.person_is_pro(p_person uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships m JOIN entities en ON en.actor_id = m.entity_actor_id
    WHERE m.user_actor_id = p_person AND (en.plan = 'pro' OR en.comped_pro_until > now())
  )
$$;
REVOKE EXECUTE ON FUNCTION public.person_is_pro(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.person_is_pro(uuid) TO service_role;

-- Définition live recopiée. En gratuit : `count`, `names` et `event_id` ne portent que sur les festivals
-- ouverts ; `later` compte les autres, `after` est le dernier mois ouvert.
CREATE OR REPLACE FUNCTION public.send_daily_new_events()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  since timestamptz := now() - interval '1 day';
  today date := (now() AT TIME ZONE 'Europe/Paris')::date;
  -- Le même calcul que l'Explorer : FREE_MONTHS et monthsAhead (apps/web-v2/src/lib).
  horizon date := date_trunc('month', today) + interval '6 months';
  everything jsonb;
  opened jsonb;
  sent integer;
BEGIN
  SELECT
    jsonb_build_object('count', count(*),
      'names', to_jsonb((array_agg(name ORDER BY created_at, id))[1:2]),
      'event_id', (array_agg(id ORDER BY created_at, id))[1]),
    jsonb_build_object('count', count(*) FILTER (WHERE start_date < horizon),
      'names', coalesce(to_jsonb((array_agg(name ORDER BY created_at, id) FILTER (WHERE start_date < horizon))[1:2]), '[]'),
      'event_id', (array_agg(id ORDER BY created_at, id) FILTER (WHERE start_date < horizon))[1],
      'later', count(*) FILTER (WHERE start_date >= horizon),
      'after', (horizon - interval '1 month')::date)
    INTO everything, opened
    FROM events
    WHERE NOT is_private AND created_at > since AND end_date >= today;
  IF (everything->>'count')::integer = 0 THEN RETURN 0; END IF;

  INSERT INTO notifications (actor_id, type, data)
  SELECT a.id, 'daily_new_events', CASE WHEN person_is_pro(a.id) THEN everything ELSE opened END
  FROM actors a
  WHERE a.kind = 'person';
  GET DIAGNOSTICS sent = ROW_COUNT;
  RETURN sent;
END; $$;

-- L'e-mail du mardi, par personne : sa formule, et ce que son réseau a en vue depuis p_since (combien de
-- festivals à venir, et qui). Mêmes règles de visibilité que community_feed : toute règle changée là-bas
-- se change ici.
DROP FUNCTION public.email_reseau(timestamptz);
CREATE FUNCTION public.email_reseau(p_since timestamptz)
RETURNS TABLE (token text, pro boolean, dates integer, people jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH hats AS (
    SELECT u.actor_id AS person, u.actor_id AS hat FROM users u
    UNION
    SELECT m.user_actor_id, m.entity_actor_id FROM memberships m
  ),
  news AS (
    SELECT DISTINCT h.person, p.event_id, p.actor_id, btrim(ap.label) AS name, ap.avatar_url AS avatar
    FROM hats h
    JOIN follows f ON f.follower_actor = h.hat
    JOIN participations p ON p.actor_id = f.following_actor
    JOIN events e ON e.id = p.event_id
    JOIN actor_public ap ON ap.actor_id = p.actor_id
    WHERE p.created_at >= p_since
      AND p.status IN ('inscrit', 'confirme', 'en_cours', 'interesse')
      AND (p.visibility = 'public' OR (p.visibility = 'amis' AND are_friends(h.hat, p.actor_id)))
      AND NOT e.is_private AND e.end_date >= (now() AT TIME ZONE 'Europe/Paris')::date
      AND btrim(ap.label) <> ''
      -- Ses propres enseignes ne sont pas son réseau.
      AND NOT EXISTS (SELECT 1 FROM hats own WHERE own.person = h.person AND own.hat = p.actor_id)
  )
  SELECT u.email_token, person_is_pro(u.actor_id),
    (SELECT count(DISTINCT n.event_id)::integer FROM news n WHERE n.person = u.actor_id),
    (SELECT coalesce(jsonb_agg(jsonb_build_object('name', w.name, 'avatar', w.avatar) ORDER BY w.name, w.actor_id), '[]')
     FROM (SELECT DISTINCT n.actor_id, n.name, n.avatar FROM news n WHERE n.person = u.actor_id) w)
  FROM users u
$$;
REVOKE EXECUTE ON FUNCTION public.email_reseau(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_reseau(timestamptz) TO service_role;
