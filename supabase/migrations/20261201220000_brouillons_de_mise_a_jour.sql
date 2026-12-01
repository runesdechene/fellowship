-- Les brouillons de mise à jour (Uriel, 01/12/2026).
--
-- POURQUOI : une note ne pouvait que se publier, et une « grosse » part aussitôt par e-mail à tous.
-- Un brouillon se prépare dans l'administration, se relit, puis se publie.
-- Une table À PART, réservée aux admins : app_updates est lisible par tout compte connecté, un
-- brouillon rangé là serait lu avant l'heure. Publier ne change pas : publish_app_update, puis le
-- brouillon s'efface. Additif : le code déployé ne lit rien de ceci.

CREATE TABLE public.app_update_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL DEFAULT '' CHECK (length(version) <= 20),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 10000),
  image_url text,
  weight text NOT NULL DEFAULT 'small' CHECK (weight IN ('small', 'big')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_update_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY app_update_drafts_admin ON public.app_update_drafts
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.app_update_drafts FROM anon;
