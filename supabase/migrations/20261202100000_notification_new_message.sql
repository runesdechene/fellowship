-- POURQUOI : prévenir quelqu'un qui a reçu un message (push sur le téléphone, e-mail si le push est
-- éteint) — Uriel, 02/12/2026. La valeur d'enum vit dans sa propre migration : une valeur ajoutée
-- ne peut pas servir dans la transaction qui la crée (modèle : 20261118130000_notification_mention).
-- La cloche ne lit pas ce type (KNOWN_TYPES) ; seule la boule rouge de l'icône Messages le dit.
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'new_message';

-- La ligne « Messages » du téléphone : allumée par défaut, donc pas de rattrapage.
ALTER TABLE public.users DROP CONSTRAINT users_push_muted_lines;
ALTER TABLE public.users ADD CONSTRAINT users_push_muted_lines CHECK (
  push_muted <@ ARRAY['deadline', 'new_edition', 'suggestions', 'friends', 'discussions', 'messages', 'new_followers', 'weekly', 'updates']
);

-- Le dernier e-mail de rappel envoyé à ce membre : il n'y en a qu'un par lecture
-- (voir messages_a_envoyer).
ALTER TABLE public.conversation_members ADD COLUMN emailed_at TIMESTAMPTZ;
