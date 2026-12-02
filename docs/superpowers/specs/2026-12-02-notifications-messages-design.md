# Notifications des nouveaux messages — conception courte

Date : 02/12/2026. Reprend « Hors de ce lot » de `2026-11-04-sujets-et-messages-design.md`.

## Pourquoi

Les messages marchent, mais personne n'est prévenu une fois l'onglet fermé : une conversation meurt
dès qu'on la quitte. Mantra : Fellowship « s'occupe du reste » — il doit dire qu'on t'a écrit.

## Ce qu'Uriel a décidé (02/12/2026)

- **L'icône Messages seule porte la boule rouge** (elle existe : `MessagesButton`). Rien dans la cloche.
- **Push sur le téléphone** pour un nouveau message.
- **E-mail si le push est désactivé.**

## Mes choix (à corriger)

- « Push désactivé » = aucun appareil enregistré (`push_subscriptions`) **ou** la ligne « Messages »
  coupée (`users.push_muted`).
- L'e-mail n'est jamais immédiat : un message encore non lu après **15 minutes** déclenche **un seul**
  e-mail par conversation ; un nouvel e-mail n'est possible qu'après une lecture. Expéditeur
  `…@equipe.flw.sh`, via Resend.
- Une sourdine de conversation coupe push et e-mail. L'auteur n'est jamais prévenu.
- Les @ restent dans la cloche, avec leur push « Discussions » : inchangés.

## Approches

- **A (retenue)** : `envoyer_message` écrit une notification `new_message` par destinataire ; le
  déclencheur existant `on_notification_send_push` la passe à `send-push`. La cloche ne lit que
  `KNOWN_TYPES` : elle ignore ce type sans rien changer. Une seule notification par conversation tant
  que la précédente n'est pas lue, pour ne pas remplir la table.
- B (écartée) : table et déclencheur à part pour les messages — plus de code pour le même effet.
- E-mail : fonction `messages-email`, appelée toutes les 5 minutes par pg_cron (modèle :
  `20261109220000_reporting_cron.sql`) ; elle lit les non-lus de plus de 15 min, sans appareil ou
  ligne coupée, pas encore prévenus (`conversation_members.emailed_at`, remise à NULL à la lecture).
- Écartée : e-mail à chaque message (vingt mails pour une conversation vive).

## Parties

1. Migration : type `new_message`, écriture dans `envoyer_message`, `emailed_at`, ligne `messages`
   dans `users_push_muted_lines`, tâche pg_cron.
2. Front : ligne « Messages » dans les réglages du téléphone (`lib/push-lines.ts`, copie
   `send-push/phrases` via `sync-push-phrases.mjs`) ; phrase du push : « <Nom> t'a écrit ».
3. Fonction `messages-email` + modèle de mail.

## Hors de ce lot

Réglage « plus d'e-mails pour les messages » (à décider si des plaintes arrivent) ; notifications
des réactions.

## Reste au constructeur

Texte exact du mail, objet et pied de page ; durée de vie de la ligne de notification.
