-- Les avis se cumulent d'une édition à l'autre (Uriel, 01/12/2026).
--
-- POURQUOI : une nouvelle édition naissait sans aucun avis, alors que ceux de l'an passé sont ce
-- qui aide à décider d'y aller. Une fiche montre désormais les avis de son édition et des
-- précédentes (events.previous_edition_id). Dans la note, le poids d'un avis est divisé par deux
-- à chaque édition plus ancienne : 1, 1/2, 1/4. Rien n'est déplacé : un avis reste sur la date
-- vécue.
--
-- La règle vit ici, en base : la fiche, l'aperçu sans compte et les statistiques publiques
-- (event_public_stats lit event_scores) disent la même note.
-- Parties des définitions live du 01/12/2026 (event_scores, get_event_reviews, apercu_fiche).

-- 1. Les éditions qu'une fiche cumule : elle-même (rang 0), puis les précédentes.
--    Une édition précédente privée ne remonte pas. Le rang borne aussi une boucle accidentelle.
CREATE VIEW public.event_editions AS
WITH RECURSIVE chaine AS (
  SELECT e.id AS fiche_id, e.id AS edition_id, e.previous_edition_id, e.start_date, 0 AS rang
  FROM public.events e
  UNION ALL
  SELECT c.fiche_id, e.id, e.previous_edition_id, e.start_date, c.rang + 1
  FROM chaine c
  JOIN public.events e ON e.id = c.previous_edition_id
  WHERE NOT e.is_private AND c.rang < 10
)
SELECT fiche_id, edition_id, start_date AS edition_start, rang FROM chaine;

-- Elle passe outre la RLS d'events : seules la vue et les fonctions ci-dessous la lisent.
REVOKE ALL ON public.event_editions FROM PUBLIC, anon, authenticated;

-- 2. La note : moyenne pondérée sur les éditions cumulées. Mêmes colonnes, mêmes types.
CREATE OR REPLACE VIEW public.event_scores AS
WITH pese AS (
  SELECT ed.fiche_id AS event_id, r.affluence, r.organisation, r.rentabilite,
    power(0.5::numeric, ed.rang) AS poids
  FROM public.event_editions ed
  JOIN public.reviews r ON r.event_id = ed.edition_id
)
SELECT event_id,
  count(*) AS review_count,
  round(sum(poids * affluence) / sum(poids), 1) AS avg_affluence,
  round(sum(poids * organisation) / sum(poids), 1) AS avg_organisation,
  round(sum(poids * rentabilite) / sum(poids), 1) AS avg_rentabilite,
  round(sum(poids * (affluence + organisation + rentabilite)) / sum(poids) / 3::numeric, 1)
    AS avg_overall
FROM pese
GROUP BY event_id;

-- 3. La liste des avis : les éditions cumulées, la plus récente en tête, chacune avec sa date.
--    Le type rendu change (edition_start) : il faut la recréer. Les droits reviennent ensuite.
DROP FUNCTION public.get_event_reviews(uuid, uuid);

CREATE FUNCTION public.get_event_reviews(p_event_id uuid, p_viewer_actor uuid)
 RETURNS TABLE(review_id uuid, event_id uuid, affluence smallint, organisation smallint, rentabilite smallint, comment text, created_at timestamp with time zone, anonymous boolean, is_self boolean, identity_visible boolean, author_actor_id uuid, author_label text, author_avatar_url text, author_slug text, edition_start date)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_viewer uuid;
  v_is_festival boolean;
BEGIN
  IF p_viewer_actor IS NOT NULL AND can_act_as(p_viewer_actor) THEN
    v_viewer := p_viewer_actor;
  ELSE
    v_viewer := NULL;                 -- acteur non contrôlé -> traité en lecteur anonyme
  END IF;
  v_is_festival := v_viewer IS NOT NULL AND EXISTS (
    SELECT 1 FROM entities e WHERE e.actor_id = v_viewer AND e.type = 'festival'
  );

  RETURN QUERY
  SELECT
    r.id, r.event_id, r.affluence, r.organisation, r.rentabilite,
    r.comment, r.created_at, r.anonymous,
    vis.self AS is_self,
    vis.visible AS identity_visible,
    CASE WHEN vis.visible THEN r.actor_id END,
    CASE WHEN vis.visible THEN ap.label END,
    CASE WHEN vis.visible THEN ap.avatar_url END,
    CASE WHEN vis.visible THEN ap.public_slug END,
    ed.edition_start
  FROM event_editions ed
  JOIN reviews r ON r.event_id = ed.edition_id
  LEFT JOIN actor_public ap ON ap.actor_id = r.actor_id
  CROSS JOIN LATERAL (
    SELECT
      (v_viewer IS NOT NULL AND can_act_as(r.actor_id)) AS self,
      (
        (v_viewer IS NOT NULL AND can_act_as(r.actor_id))
        OR ( r.anonymous = false AND NOT v_is_festival
             AND v_viewer IS NOT NULL AND are_friends(v_viewer, r.actor_id) )
      ) AS visible
  ) vis
  WHERE ed.fiche_id = p_event_id
  ORDER BY ed.rang, r.created_at DESC, r.id;
END; $function$;

GRANT EXECUTE ON FUNCTION public.get_event_reviews(uuid, uuid) TO anon, authenticated;

-- 4. L'aperçu sans compte : son extrait vient de l'édition la plus récente qui en a un, daté d'elle.
CREATE OR REPLACE FUNCTION public.apercu_fiche(p_event uuid)
 RETURNS TABLE(avis integer, note numeric, extrait text, extrait_annee integer, questions integer, exposants integer, metiers jsonb, visages text[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH fiche AS (
    SELECT id, start_date FROM public.events WHERE id = p_event AND is_private = false
  ),
  presents AS (
    SELECT p.actor_id, p.created_at FROM public.participations p JOIN fiche f ON f.id = p.event_id
    WHERE p.status IN ('inscrit', 'confirme') AND p.visibility = 'public'
  ),
  extrait AS (
    SELECT r.comment, ed.edition_start FROM fiche f
    JOIN public.event_editions ed ON ed.fiche_id = f.id
    JOIN public.reviews r ON r.event_id = ed.edition_id
    WHERE btrim(coalesce(r.comment, '')) <> ''
    ORDER BY ed.rang, length(r.comment) DESC, r.created_at DESC, r.id
    LIMIT 1
  ),
  metiers AS (
    SELECT min(btrim(e.craft_type)) AS metier, count(*)::integer AS n
    FROM presents pr JOIN public.entities e ON e.actor_id = pr.actor_id
    WHERE btrim(coalesce(e.craft_type, '')) <> ''
    GROUP BY lower(btrim(e.craft_type))
    ORDER BY n DESC, metier ASC
    LIMIT 3
  ),
  visages AS (
    SELECT a.avatar_url, pr.created_at, pr.actor_id FROM presents pr JOIN public.actor_public a ON a.actor_id = pr.actor_id
    WHERE btrim(coalesce(a.avatar_url, '')) <> ''
    ORDER BY pr.created_at, pr.actor_id
    LIMIT 6
  )
  SELECT
    coalesce((SELECT s.review_count FROM public.event_scores s JOIN fiche f ON f.id = s.event_id), 0)::integer,
    (SELECT s.avg_overall FROM public.event_scores s JOIN fiche f ON f.id = s.event_id),
    (SELECT comment FROM extrait),
    (SELECT extract(year FROM edition_start)::integer FROM extrait),
    (SELECT count(*) FROM public.event_threads t JOIN fiche f ON f.id = t.event_id
      WHERE t.audience = 'exposant')::integer,
    (SELECT count(*) FROM presents)::integer,
    coalesce((SELECT jsonb_agg(jsonb_build_object('metier', metier, 'n', n) ORDER BY n DESC, metier ASC) FROM metiers), '[]'::jsonb),
    coalesce((SELECT array_agg(avatar_url ORDER BY created_at, actor_id) FROM visages), '{}'::text[]);
$function$;
