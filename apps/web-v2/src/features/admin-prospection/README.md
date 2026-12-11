# features/admin-prospection

La page Prospection de l'administration (`/admin/prospection`) : ce qu'il y a à faire chaque matin
(maquette Claude Design « Prospection — la page du matin », 11/12/2026). La page Prospects sert à
voir chacun en détail.

- `ProspectionPage.tsx` — la page : date, trois choses du matin, réponses, lot du jour, relances.
- `ProspectionOverview.tsx` — le bas de page : envoyés récemment (7 jours) et où on en est.
- `LotCard.tsx` — le lot du jour : modèle, aperçu à retoucher, envoi par ligne ou des cochés.
- `Who.tsx` — l'avatar et le nom d'un prospect en tête de ligne.
- `useProspection.ts` — charge réponses, brouillons (`prospect_brouillons`), modèles, et l'état de
  chaque prospect (vue `prospect_suivi`).

La règle de relance vit dans la vue `prospect_suivi` (Uriel, 11/12/2026) : 7 jours sans réponse
après le premier mail → « à relancer » ; une seule relance ; 7 jours sans réponse ensuite → « n'a
jamais répondu ». La tâche du matin `prospects_relancer` coche « À relancer » selon la même vue.

Les brouillons sont préparés par le Prospecteur (`scripts/prospection.mts`, tâche du matin).
