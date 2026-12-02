-- POURQUOI : un message resté non lu 15 minutes prévient par e-mail ceux dont le push est éteint
-- (Uriel, 02/12/2026). Jamais à chaque message : un seul e-mail par conversation, jusqu'à ce que le
-- membre la lise (emailed_at < last_read_at rouvre la porte). La fonction messages-email décide
-- ensuite qui n'a pas de push ; ici, seulement ce qui attend.

-- Les non-lus d'avant ce lot ne partent pas en e-mail d'un coup : tous les membres sont réputés
-- déjà prévenus ; leur prochain passage dans la conversation rouvre la porte.
UPDATE public.conversation_members SET emailed_at = now();

CREATE OR REPLACE FUNCTION public.messages_a_envoyer(p_delai interval DEFAULT interval '15 minutes')
RETURNS TABLE (conversation_id uuid, member_actor uuid, unread integer, author_name text, title text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT cm.conversation_id, cm.actor_id, count(m.id)::integer,
         COALESCE((array_agg(ap.label ORDER BY m.created_at DESC))[1], 'Quelqu''un'),
         COALESCE(c.mot, c.title)
  FROM conversation_members cm
  JOIN conversations c ON c.id = cm.conversation_id
  JOIN messages m ON m.conversation_id = cm.conversation_id
    AND m.author_actor <> cm.actor_id AND m.created_at > cm.last_read_at
  LEFT JOIN actor_public ap ON ap.actor_id = m.author_actor
  WHERE NOT cm.muted AND (cm.emailed_at IS NULL OR cm.emailed_at < cm.last_read_at)
  GROUP BY cm.conversation_id, cm.actor_id, c.mot, c.title
  HAVING min(m.created_at) < now() - p_delai
$$;
REVOKE ALL ON FUNCTION public.messages_a_envoyer(interval) FROM PUBLIC, anon, authenticated;

-- Appelle messages-email, à l'adresse de send-push (même projet, même secret d'en-tête) ; sans
-- l'une ou l'autre dans le Vault, ne fait rien. pg_net n'attend pas la réponse.
CREATE OR REPLACE FUNCTION public.messages_lancer_emails()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  fn_url text;
  fn_secret text;
BEGIN
  SELECT replace(decrypted_secret, 'send-push', 'messages-email') INTO fn_url
    FROM vault.decrypted_secrets WHERE name = 'send_push_url';
  SELECT decrypted_secret INTO fn_secret FROM vault.decrypted_secrets WHERE name = 'push_trigger_secret';
  IF fn_url IS NULL OR fn_secret IS NULL THEN RETURN; END IF;

  PERFORM net.http_post(
    url := fn_url,
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Push-Secret', fn_secret),
    timeout_milliseconds := 60000
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.messages_lancer_emails() FROM PUBLIC, anon, authenticated;

SELECT cron.schedule('messages-emails', '*/5 * * * *', 'select public.messages_lancer_emails()');
