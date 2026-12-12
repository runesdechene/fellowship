-- POURQUOI : l'app nettoie l'adresse d'une vitrine (cleanSlug), mais la base acceptait n'importe quoi
-- par un appel direct. « /exemple.com » aurait transformé tous les liens vers cette vitrine
-- (flw.sh/<adresse>) en liens vers un autre site. Même alphabet que cleanSlug ; les 66 adresses
-- existantes le respectent (vérifié le 12/12/2026).
ALTER TABLE public.entities
  ADD CONSTRAINT entities_public_slug_format CHECK (public_slug ~ '^[a-z0-9-]+$');
