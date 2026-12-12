-- POURQUOI : l'e-mail du mardi s'ouvre sur l'actualité du réseau (Uriel, 12/12/2026) : pour chaque
-- destinataire, les festivals à venir où ses abonnements vont, candidatent ou s'intéressent depuis
-- p_since, quatre au plus, les plus suivis d'effet d'abord.
-- community_feed ne peut pas servir : elle exige d'être la personne connectée. Les règles de
-- visibilité sont les siennes, pour chaque casquette (la personne et ses enseignes) : une date
-- « amis » ne se montre qu'à un ami, une date privée à personne. Toute règle changée là-bas se change ici.
CREATE FUNCTION public.email_reseau(p_since timestamptz)
RETURNS TABLE (token text, festivals jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH hats AS (
    SELECT u.actor_id AS person, u.actor_id AS hat FROM users u
    UNION
    SELECT m.user_actor_id, m.entity_actor_id FROM memberships m
  ),
  news AS (
    SELECT DISTINCT h.person, p.event_id, p.actor_id, p.status
    FROM hats h
    JOIN follows f ON f.follower_actor = h.hat
    JOIN participations p ON p.actor_id = f.following_actor
    WHERE p.created_at >= p_since
      AND p.status IN ('inscrit', 'confirme', 'en_cours', 'interesse')
      AND (p.visibility = 'public' OR (p.visibility = 'amis' AND are_friends(h.hat, p.actor_id)))
      -- Ses propres enseignes ne sont pas son réseau.
      AND NOT EXISTS (SELECT 1 FROM hats own WHERE own.person = h.person AND own.hat = p.actor_id)
  ),
  named AS (
    SELECT n.person, n.event_id, btrim(ap.label) AS name, ap.avatar_url AS avatar,
      CASE n.status WHEN 'en_cours' THEN 'applied' WHEN 'interesse' THEN 'interested' ELSE 'going' END AS kind
    FROM news n JOIN actor_public ap ON ap.actor_id = n.actor_id
    WHERE btrim(ap.label) <> ''
  ),
  ranked AS (
    SELECT n.person, e.start_date, e.id,
      -- Y aller ou candidater compte trois fois plus que s'y intéresser.
      row_number() OVER (PARTITION BY n.person
        ORDER BY sum(CASE n.kind WHEN 'interested' THEN 1 ELSE 3 END) DESC, e.start_date, e.id) AS rank,
      jsonb_build_object('name', e.name, 'city', e.city, 'start_date', e.start_date, 'end_date', e.end_date,
        'slug', e.slug, 'tags', e.tags,
        'people', jsonb_agg(jsonb_build_object('name', n.name, 'avatar', n.avatar, 'kind', n.kind)
          ORDER BY array_position(ARRAY['going', 'applied', 'interested'], n.kind), n.name)) AS festival
    FROM named n JOIN events e ON e.id = n.event_id
    WHERE NOT e.is_private AND e.end_date >= (now() AT TIME ZONE 'Europe/Paris')::date
    GROUP BY n.person, e.id
  )
  SELECT u.email_token, jsonb_agg(r.festival ORDER BY r.rank)
  FROM ranked r JOIN users u ON u.actor_id = r.person
  WHERE r.rank <= 4
  GROUP BY u.actor_id
$$;
REVOKE EXECUTE ON FUNCTION public.email_reseau(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_reseau(timestamptz) TO service_role;
