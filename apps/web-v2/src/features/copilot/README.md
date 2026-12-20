# features/copilot — le copilote

Une seule chose à faire à la fois (`/copilote`), appelée à remplacer le tableau de bord. Maquette du
20/12/2026 : la pile de notes blanches et le robot, rien d'autre.

- `CopilotPage.tsx` — l'écran : le bonjour, le mot qui suit une réponse et « Annuler », la pile.
- `CopilotDeck.tsx` — la pile : la note du dessus se lit, les suivantes dépassent, la réglée part.
- `CopilotRobot.tsx` — le robot, réveillé derrière la note ou endormi quand tout est en ordre.
- `useCopilot.ts` — les données, et ce que fait chaque réponse.
- `copilotAnswers.ts` — les écritures en base, chacune avec de quoi l'annuler.

Quelles notes et dans quel ordre : `lib/copilot.ts`. Les « Plus tard » : `lib/copilot-memory.ts`.
