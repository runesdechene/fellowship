---
paths:
  - "supabase/functions/reporting-*/**"
  - "supabase/functions/_shared/reporting-*"
  - "apps/web-v2/src/features/reporting/**"
---

# Reporting (e-reporting, e-mail au comptable, flux)

## Construit n'est pas en marche

**Le piège** (01/12/2026) : le reporting a été bâti et essayé en local du 09 au 11/11. Les migrations
étaient en prod, la tâche de 5 h affichait « réussie », mais aucune fonction n'était déployée, aucun
secret posé. Les comptes rendus décrivaient son fonctionnement au présent. Uriel a laissé passer tout
novembre en le croyant en marche.

**How to apply :** dire en tête de compte rendu ce qui ne tourne pas encore. « Ça marche » se prouve
dans les résultats en ligne (lignes en base, réponse de la fonction), jamais par la mention
« succeeded » de `cron.job_run_details` : sans ses secrets, `reporting_lancer_quotidien` ne fait rien.
Le bac à sable ne concerne que SuperPDP : le serveur, lui, doit être en ligne.

## L'adresse remplie n'est pas forcément celle du comptable

**Le piège** (01/12/2026) : un envoi est enregistré « à l'expert-comptable » dès qu'il part à
l'adresse du champ. Uriel y avait mis la sienne pour essayer ; j'ai annoncé que le comptable avait
reçu, après avoir vérifié qu'une adresse était remplie sans la lire.

**How to apply :** avant de dire à qui un e-mail est parti, lire `envoye_a` dans
`reporting_recap_envois`. Un essai se fait champ vide.

## Les fonctions se vérifient avant de partir

`node --test supabase/functions/_shared/reporting-*.test.ts`, puis Deno dans une copie isolée
(`dev.md`). Enchaîner par `&&` : le 01/12, un commit et un déploiement sont partis avec un test rouge
parce que la commande continuait après l'échec.
