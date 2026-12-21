# features/copilot — le copilote

L'accueil de l'app (`/`) pour un Conquérant ; sans Conquérant, `/copilote`, notes floutées (21/12/2026) : une seule chose à faire à la fois. Il a remplacé le tableau de bord le
20/12/2026. Maquette du même jour : la pile de notes blanches et le robot, rien d'autre.

- `CopilotRoutes.tsx` — `/` et `/copilote` selon le forfait : l'accueil d'un Conquérant ; sans lui, le calendrier, et le copilote aux notes floutées.
- `CopilotPage.tsx` — l'écran : le bonjour, la pile, et sous elle le mot qui suit une réponse avec « Annuler ».
- `CopilotHistory.tsx` — « Revenir sur un choix » (`/historique`) : les refus du dernier mois, et « Reprendre ».
- `CopilotDeck.tsx` — la pile : la note du dessus se lit, les suivantes dépassent, la réglée part.
- `CopilotRobot.tsx` — le robot, réveillé derrière la note ou endormi quand tout est en ordre.
- `useCopilot.ts` — les données, et ce que fait chaque réponse.
- `copilotLoad.ts` — ce que le copilote lit en plus du tableau de bord, et la pile du jour, figée à la première ouverture (table `copilot_days`).
- `copilotCamp.ts` — le camp au bord du lac (montagne, lac, feu, auvent), où le camion se gare quand tout est en ordre.
- `copilotRocket.ts` — la fusée : à vingt dates et plus sur la frise, le camion crache une flamme et lève le nez.
- `copilotAnswers.ts` — les écritures en base, chacune avec de quoi l'annuler.
- `copilotNews.ts` — les nouvelles du réseau glissées dans la pile : festivals ajoutés, comptes à connaître, et les festivals écartés du mois, qu'on peut reprendre.
- `useDashboard.ts` — les dates à venir, leurs dossiers et le dernier bilan vide (hérité du tableau de bord).
- `useSuggestions.ts` — les festivals suggérés, et « Pas pour moi ».
- `PaymentBanner.tsx` — la bande du paiement échoué, vers l'espace Stripe.
- `PhoneInvite.tsx` — l'invitation à recevoir les alertes sur cet appareil.

Quelles notes et dans quel ordre : `lib/copilot.ts`. Ce que Lowe retient des réponses (table
`copilot_answers`, sur tous les appareils) : `lib/copilot-memory.ts`. Le profil écrit chaque matin par la
routine IA (table `copilot_profiles`), qui trie les idées : `lib/copilot-profile.ts`.
