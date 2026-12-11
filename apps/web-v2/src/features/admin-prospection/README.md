# features/admin-prospection

La page Prospection de l'administration (`/admin/prospection`) : ce qu'il y a à faire chaque matin
(maquette Claude Design « Prospection — la page du matin », 11/12/2026). La page Prospects sert à
voir chacun en détail.

- `ProspectionPage.tsx` — la page : date, trois choses du matin, réponses, lot du jour, relances.
- `LotCard.tsx` — le lot du jour : le texte, une case par exposant, l'envoi par prospect-send.
- `useProspection.ts` — charge réponses, brouillons (`prospect_brouillons`), relances et restants.

Les brouillons sont préparés par le Prospecteur (`scripts/prospection.mts`, tâche du matin).
