-- POURQUOI : un nouveau message prévient ses destinataires sur leur téléphone (Uriel, 02/12/2026).
-- Une notification `new_message` par membre, écrite `read = true` : la cloche ne la compte jamais,
-- seule la boule rouge de l'icône Messages le dit. Le déclencheur existant (on_notification_send_push)
-- la passe à send-push.
-- UNE par série de non-lus : si le membre a déjà un message non lu d'un autre dans la conversation,
-- le téléphone a déjà sonné, il ne sonne pas à chaque ligne. Il resonne après une lecture.
-- Ni l'auteur, ni une sourdine, ni quelqu'un déjà prévenu par un @ (prevenir_mentions) sur ce message.
CREATE OR REPLACE FUNCTION public.prevenir_destinataires(p_message UUID)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO notifications (actor_id, type, read, data)
  SELECT cm.actor_id, 'new_message'::notification_type, true,
         jsonb_build_object(
           'actor_id', m.author_actor, 'actor_name', COALESCE(ap.label, 'Quelqu''un'),
           'actor_avatar_url', ap.avatar_url, 'conversation_id', m.conversation_id,
           'title', COALESCE(c.mot, c.title))
  FROM messages m
  JOIN conversations c ON c.id = m.conversation_id
  JOIN conversation_members cm ON cm.conversation_id = m.conversation_id
  LEFT JOIN actor_public ap ON ap.actor_id = m.author_actor
  WHERE m.id = p_message
    AND cm.actor_id <> m.author_actor
    AND NOT cm.muted
    AND NOT m.mentions @> jsonb_build_array(jsonb_build_object('id', cm.actor_id::text))
    AND NOT EXISTS (
      SELECT 1 FROM messages o
      WHERE o.conversation_id = m.conversation_id AND o.id <> m.id
        AND o.author_actor <> cm.actor_id AND o.created_at > cm.last_read_at);
$$;
REVOKE ALL ON FUNCTION public.prevenir_destinataires(UUID) FROM PUBLIC, anon, authenticated;

-- Définition live copiée entière (02/12/2026) ; seul l'appel à prevenir_destinataires est ajouté.
CREATE OR REPLACE FUNCTION public.envoyer_message(p_actor uuid, p_conversation uuid, p_body text DEFAULT NULL::text, p_media_path text DEFAULT NULL::text, p_media_kind message_media DEFAULT NULL::message_media, p_event uuid DEFAULT NULL::uuid, p_mentions uuid[] DEFAULT NULL::uuid[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_kind public.conversation_kind;
  v_member BOOLEAN;
  v_id UUID;
BEGIN
  IF NOT can_act_as(p_actor) THEN RAISE EXCEPTION 'Action non autorisée.'; END IF;
  IF NOT media_belongs_to(p_media_path, p_actor) THEN RAISE EXCEPTION 'Média invalide.'; END IF;
  IF p_event IS NOT NULL AND NOT EXISTS (SELECT 1 FROM events WHERE id = p_event AND NOT is_private) THEN
    RAISE EXCEPTION 'Festival introuvable.';
  END IF;

  SELECT kind INTO v_kind FROM conversations WHERE id = p_conversation;
  IF v_kind IS NULL THEN RAISE EXCEPTION 'Conversation introuvable.'; END IF;
  v_member := EXISTS (SELECT 1 FROM conversation_members
                      WHERE conversation_id = p_conversation AND actor_id = p_actor);

  IF v_kind = 'sujet' THEN
    IF NOT sujet_is_open(p_conversation) THEN RAISE EXCEPTION 'Ce sujet est clôturé.'; END IF;
    IF NOT v_member THEN
      IF NOT actor_sees_sujet(p_actor, p_conversation) THEN
        RAISE EXCEPTION 'Conversation introuvable.';
      END IF;
      -- Écrire dans un sujet en fait un participant : il rejoint sa boîte Messages.
      INSERT INTO conversation_members (conversation_id, actor_id) VALUES (p_conversation, p_actor);
    END IF;
  ELSIF NOT v_member THEN
    RAISE EXCEPTION 'Conversation introuvable.';
  END IF;

  INSERT INTO messages (conversation_id, author_actor, body, media_path, media_kind, event_id, mentions)
  VALUES (p_conversation, p_actor, NULLIF(btrim(p_body), ''), p_media_path, p_media_kind, p_event,
          CASE WHEN v_kind = 'sujet' THEN mentions_de(p_body, p_mentions) ELSE '[]'::jsonb END)
  RETURNING id INTO v_id;
  PERFORM prevenir_mentions(v_id, '[]'::jsonb);
  PERFORM prevenir_destinataires(v_id);
  UPDATE conversations SET last_message_at = now() WHERE id = p_conversation;
  UPDATE conversation_members SET last_read_at = now()
  WHERE conversation_id = p_conversation AND actor_id = p_actor;
  RETURN v_id;
END;
$function$;
