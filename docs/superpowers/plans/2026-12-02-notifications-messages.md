# Notifications des nouveaux messages — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** prévenir par push, puis par e-mail si le push est éteint, quelqu'un qui a reçu un message ; la boule rouge de l'icône Messages reste le seul signe dans l'app.

**Architecture:** `envoyer_message` écrit une notification `new_message` (déjà lue, jamais lue par la cloche) que le déclencheur existant passe à `send-push`. Une tâche pg_cron toutes les 5 min appelle la fonction `messages-email` pour les messages non lus depuis 15 min, sans appareil ou ligne « Messages » coupée.

**Tech Stack:** Postgres (pg_cron, pg_net, Vault), Supabase Edge Functions (Deno), Resend, V2 React/TS, vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-notifications-messages-design.md`

## Global Constraints

- Migrations horodatées **après** `ls supabase/migrations | tail -3` ; tout `CREATE OR REPLACE` part de la définition **live** (`pg_get_functiondef`) copiée entière ; en tête, le POURQUOI. Appliquées par `node_modules/supabase/bin/supabase.exe db push --linked`, jamais `apply_migration`.
- Une valeur d'enum se crée dans une migration **à part**, avant son premier usage (modèle : `20261118130000_notification_mention.sql`).
- E-mail : Resend, expéditeur en `@equipe.flw.sh` uniquement. L'adresse d'une personne se lit par `auth.admin.getUserById(users.actor_id)`.
- V2 : pas de `any`, 400 lignes max par fichier, en-tête QUOI/POURQUOI, README de dossier, aucune valeur en dur dans les `.css`. Lint = `pnpm --filter web-v2 lint` jugé sur son code de sortie.
- Un fichier de `src/lib` partagé avec `send-push` : relancer `node scripts/sync-push-phrases.mjs` (depuis `apps/web-v2/`).
- Tests de base sur la prod : **aucune écriture durable**. Un `DO $$ … RAISE EXCEPTION $$` qui rend ses constats dans le message d'erreur annule tout.
- Une sourdine de conversation (`conversation_members.muted`) coupe push **et** e-mail ; l'auteur n'est jamais prévenu.

## Review Focus

- Un 2ᵉ message pendant qu'un 1ᵉʳ reste non lu ne crée pas de 2ᵉ notification (tâche 2, test A).
- Un message sans texte (photo seule, `body` NULL) se dit quand même : « t’a écrit » (tâches 1 et 3).
- Une enseigne destinataire à deux membres, un seul avec push : un seul e-mail, à celui sans push (tâche 3).
- Lecture avant 15 min : aucun e-mail ; un nouveau message après lecture : un nouvel e-mail possible (tâche 2, test C).
- Un message supprimé qui était le seul non lu : aucun e-mail (tâche 2, test D).
- Une personne @mentionnée dans un sujet n'a pas deux push, `mention` et `new_message` (tâche 2, test B).

---

### Task 1: Le type, la ligne « Messages » et la phrase

**Files:**
- Create: `supabase/migrations/<horodatage>_notification_new_message.sql`
- Modify: `apps/web-v2/src/lib/notifications.ts` (`notificationPhrase`, pas `KNOWN_TYPES`)
- Modify: `apps/web-v2/src/lib/push-lines.ts` (`PushLine`, `PUSH_LINES`, `LINE_OF_TYPE`)
- Modify: `apps/web-v2/src/lib/notifications.test.ts`, `push-lines.test.ts`
- Regenerate: `apps/web-v2/src/types/supabase.ts` ; `supabase/functions/send-push/phrases/` (script de synchro)

**Interfaces:**
- Produces: type `notification_type` valeur `new_message` ; ligne `messages` dans `users_push_muted_lines` ; colonne `conversation_members.emailed_at timestamptz NULL` ; `notificationPhrase('new_message', data)` ; `lineOf('new_message') === 'messages'`. `data` d'une notification : `{ actor_id, actor_name, actor_avatar_url, conversation_id, title }` (`title` : NULL pour une conversation à deux).

- [ ] **Step 1: tests (rouges).** Dans `notifications.test.ts` : `said(notificationView(row('new_message', { actor_name: 'Lia Céramique', conversation_id: 'c1', title: null })))` vaut `**Lia Céramique** t’a écrit.`, `href` vaut `/messages/c1` ; avec `title: 'Covoit’'` : `**Lia Céramique** a écrit dans « Covoit’ ».` ; `KNOWN_TYPES` ne contient pas `new_message`. Dans `push-lines.test.ts` : `lineOf('new_message')` vaut `'messages'` et `PUSH_LINES` contient une ligne `messages` non Pro.
- [ ] **Step 2:** lancer `pnpm --filter web-v2 exec vitest run src/lib/notifications.test.ts src/lib/push-lines.test.ts` — attendu : ÉCHEC.
- [ ] **Step 3:** migration (`ALTER TYPE … ADD VALUE IF NOT EXISTS 'new_message'`, `ADD COLUMN emailed_at`, nouvelle contrainte `users_push_muted_lines` = l'ancienne liste + `'messages'`, ancienne contrainte retirée). Modèle de la contrainte : `20261010150100_suggestions.sql`.
- [ ] **Step 4:** code — `PushLine` gagne `'messages'` ; entrée `PUSH_LINES` `{ key: 'messages', title: 'Messages', detail: 'Quand quelqu’un t’écrit', pro: false }` placée après `discussions` ; `LINE_OF_TYPE.new_message = 'messages'` ; `notificationPhrase` : cas `new_message` (phrases ci-dessus, `icon: 'reply'`, `picture` non concernée : le type n'est pas dans `BY_SOMEONE`).
- [ ] **Step 5:** `node scripts/sync-push-phrases.mjs` puis tests du Step 2 + `src/lib/push-copy.test.ts` — attendu : PASS.
- [ ] **Step 6:** appliquer la migration (`db push --linked`), régénérer les types (commande de `.claude/rules/supabase.md`), `pnpm --filter web-v2 exec tsc -b` et `pnpm --filter web-v2 lint` — attendu : code 0.
- [ ] **Step 7:** `pnpm dev`, ouvrir Réglages › Notifications : la ligne « Messages » paraît comme les autres et se coupe / se rallume. Commit : `feat(messages): le type new_message et la ligne Messages des réglages du téléphone`.

### Task 2: Écrire la notification à l'envoi d'un message

**Files:**
- Create: `supabase/migrations/<horodatage>_messages_notifier.sql`

**Interfaces:**
- Consumes: tâche 1 (type, `data`).
- Produces: `public.prevenir_destinataires(p_message uuid) RETURNS void` (SECURITY DEFINER, `search_path = public`, `REVOKE` à public/anon/authenticated) ; `envoyer_message` l'appelle après l'insertion du message.

- [ ] **Step 1: sonder avant d'écrire** — lire la définition **live** de `envoyer_message` (`pg_get_functiondef`) et dire comment `messages.mentions` y est remplie (appel de `prevenir_mentions`, après ou avant ?). Noter les noms réels des colonnes de titre de `conversations` (`mot`, `title`).
- [ ] **Step 2:** écrire `prevenir_destinataires` : une ligne `notifications (actor_id, type 'new_message', read = true, data)` par membre de la conversation tel que : ≠ auteur, `muted = false`, **aucun** autre message d'un autre auteur plus récent que son `last_read_at` (le message qui vient d'être inséré mis à part), et absent de `messages.mentions` du message. `read = true` : la cloche ne le compte jamais. `title` = titre ou mot de la conversation, NULL pour une conversation à deux.
- [ ] **Step 3:** `envoyer_message` : copie entière de la définition live, plus l'appel `PERFORM prevenir_destinataires(v_id)` avant le `RETURN`.
- [ ] **Step 4: tests rouges d'abord, joués en prod par un `DO` annulé** (deux acteurs réels de test lus en base, une conversation créée dans le bloc) : A — deux messages d'affilée d'un auteur : 1 notification `new_message` chez le destinataire ; B — destinataire @mentionné dans un sujet : 0 `new_message` ; C — après `marquer_lu` puis un nouveau message : 2ᵉ notification ; E — membre en sourdine : 0. Attendu avant la migration : les constats annoncent 0 partout ; après : 1, 0, 2, 0.
- [ ] **Step 5:** appliquer (`db push --linked`), rejouer les tests du Step 4 — attendu : 1, 0, 2, 0. Commit : `feat(messages): un nouveau message écrit sa notification (push)`.

### Task 3: L'e-mail si le push est éteint

**Files:**
- Create: `supabase/migrations/<horodatage>_messages_email_cron.sql`
- Create: `supabase/functions/_shared/message-mail.ts`, `apps/web-v2/src/lib/message-mail.test.ts` (même import que `update-mail.test.ts`)
- Create: `supabase/functions/messages-email/index.ts`
- Modify: `supabase/config.toml` (`[functions.messages-email]`, `verify_jwt = false`, commentaire comme `send-push`)

**Interfaces:**
- Produces (SQL): `public.messages_a_envoyer(p_delai interval DEFAULT interval '15 minutes') RETURNS TABLE (conversation_id uuid, member_actor uuid, unread integer, author_name text, title text)` — membres, `muted = false`, dont le plus ancien message non lu d'un autre auteur a plus de `p_delai`, et `emailed_at IS NULL OR emailed_at < last_read_at` ; `author_name` = l'auteur du dernier message non lu (`actor_public.label`). `public.messages_lancer_emails() RETURNS void` : lit `send_push_url` et `push_trigger_secret` du Vault, poste sur l'adresse où `send-push` est remplacé par `messages-email`, en-tête `X-Push-Secret` ; sans l'un des deux, ne fait rien. Tâche `cron.schedule('messages-emails', '*/5 * * * *', …)`.
- Produces (TS): `composeMessageEmail(o: { authorName: string; title: string | null; unread: number; url: string }): { subject: string; text: string; html: string }`.
- Produces (fonction): POST avec `X-Push-Secret` = `PUSH_TRIGGER_SECRET`, sinon 401 ; rend `ok`.

- [ ] **Step 1: tests rouges de `composeMessageEmail`** : conversation à deux → objet `Lia t’a écrit sur Fellowship` ; avec titre `Covoit’` → `Lia a écrit dans « Covoit’ »` ; `unread: 3` ajoute `(+2)` à l'objet ; le texte contient `url` ; un nom `<b>` est échappé dans le HTML. Lancer — attendu : ÉCHEC.
- [ ] **Step 2:** écrire `message-mail.ts` (`escape` comme `update-mail.ts`) ; tests — attendu : PASS. Pied du mail : « Pour ne plus recevoir de messages d’une conversation, mets-la en sourdine dans Fellowship. »
- [ ] **Step 3:** migration : `messages_a_envoyer`, `messages_lancer_emails`, tâche cron. Test annulé en prod (même technique que la tâche 2) : message ancien de 20 min non lu → 1 ligne ; de 5 min → 0 ; lu avant → 0 ; `emailed_at` postérieur à `last_read_at` → 0 ; message supprimé (D) → 0.
- [ ] **Step 4:** `index.ts` : appeler `messages_a_envoyer()` ; pour chaque ligne, résoudre les personnes (`peopleOf` comme dans `send-push/index.ts`) ; une personne reçoit l'e-mail seulement si elle n'a **aucune** ligne `push_subscriptions` **ou** `'messages'` dans son `push_muted` ; adresse par `auth.admin.getUserById` ; envoi `POST https://api.resend.com/emails` depuis `Fellowship <messages@equipe.flw.sh>` ; puis `UPDATE conversation_members SET emailed_at = now()` pour la ligne, même si personne n'a eu d'e-mail. Un échec d'envoi n'écrit pas `emailed_at` (réessai au tour suivant) et se tait côté appelant.
- [ ] **Step 5:** `pnpm --filter web-v2 lint`, appliquer la migration, déployer : `node_modules/supabase/bin/supabase.exe functions deploy messages-email --project-ref trbxpsknbtisqwefqoub`, **et** `functions deploy send-push` (phrases changées). Lire la source déployée de `send-push` (`get_edge_function`) : elle doit contenir `new_message`. Commit : `feat(messages): un e-mail quand le push est éteint et que le message attend`.

### Task 4: Mise en ligne et essai réel

- [ ] **Step 1:** monter `apps/web-v2/package.json` à `3.44.0` (Edit, pas Set-Content), `pnpm --filter web-v2 lint`, `exec tsc -b`, `vitest run`, commit, push.
- [ ] **Step 2:** `.claude/rules/deploiement.md` : `git worktree list`, `curl -s https://flw.sh/version.json`, `pnpm deploy:v2`, vérifier le brouillon, `pnpm deploy:v2:prod`.
- [ ] **Step 3: essai avec Uriel**, deux comptes à lui : (a) téléphone avec push, message de l'un à l'autre → push reçu, boule rouge sur l'icône Messages, rien dans la cloche, aucun e-mail après 15 min si lu ; (b) ligne « Messages » coupée, message laissé non lu → un seul e-mail dans les 20 min ; (c) deuxième message → pas de second e-mail.
- [ ] **Step 4:** `_État.md` du vault : une ligne « Tranché » (notifications des messages : push, e-mail si push éteint après 15 min, boule rouge seule) et cocher « Concevoir les notifications des nouveaux messages ».
