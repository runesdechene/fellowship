-- POURQUOI : un festival publié par L'explorateur est ajouté par l'enseigne Fellowship, sans personne
-- derrière. L'histoire de la fiche ne lisait que le nom d'une personne, et affichait encore « ajouté
-- par un compte supprimé » (Uriel, 12/12/2026). Sans personne, l'enseigne signe de son nom et de son
-- image. Définition live recopiée, seul l'auteur change.

CREATE OR REPLACE FUNCTION public.histoire_evenement(p_event uuid)
 RETURNS TABLE(id bigint, created_at timestamp with time zone, author_name text, author_brand text, author_avatar text, note text, changed text[], is_origin boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH snap AS (
    SELECT v.id, v.created_at, v.author_user, v.author_entity, v.note,
           to_jsonb(v) - ARRAY['id','event_id','author_user','author_entity','created_at','note'] AS fields
      FROM event_versions v WHERE v.event_id = p_event AND _evenement_lisible(p_event)
  ), seq AS (
    SELECT s.*, lag(s.fields) OVER (ORDER BY s.id) AS before FROM snap s
  )
  SELECT seq.id, seq.created_at, coalesce(u.display_name, en.brand_name),
         CASE WHEN u.actor_id IS NOT NULL THEN en.brand_name END,
         CASE WHEN u.actor_id IS NULL THEN en.avatar_url ELSE u.avatar_url END, seq.note,
         CASE WHEN seq.before IS NULL THEN ARRAY[]::text[]
              ELSE ARRAY(SELECT f.key FROM jsonb_each(seq.fields) f
                          WHERE f.value IS DISTINCT FROM seq.before -> f.key ORDER BY f.key) END,
         seq.before IS NULL
    FROM seq
    LEFT JOIN users u ON u.actor_id = seq.author_user
    LEFT JOIN entities en ON en.actor_id = seq.author_entity
  UNION ALL
  -- Jamais modifiée : la fiche d'origine, sans version écrite.
  SELECT NULL::bigint, e.created_at, coalesce(u.display_name, en.brand_name),
         CASE WHEN u.actor_id IS NOT NULL THEN en.brand_name END,
         CASE WHEN u.actor_id IS NULL THEN en.avatar_url ELSE u.avatar_url END, NULL,
         ARRAY[]::text[], true
    FROM events e
    LEFT JOIN users u ON u.actor_id IN (e.acted_by_user_id, e.created_by_actor)
    LEFT JOIN entities en ON en.actor_id = e.created_by_actor
   WHERE e.id = p_event AND _evenement_lisible(p_event)
     AND NOT EXISTS (SELECT 1 FROM event_versions v WHERE v.event_id = p_event)
  ORDER BY 1 DESC NULLS LAST;
$function$;
