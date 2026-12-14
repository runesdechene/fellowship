# features/explorer

L'écran Festivals (`/festivals`, Explorer jusqu'au 14/12/2026) : l'accueil suit la maquette « Explorer — le mur d'affiches » validée
le 14/12/2026 (Claude Design) ; les résultats, la maquette `2027 — Explorer · résultats`.

- `ExplorerPage.tsx` — l'écran : titre, recherche, compteur, podium, puis le mur d'affiches ou les
  résultats. Tout l'état vit dans l'adresse.
- `SearchBar.tsx` — Rechercher, et les filtres en modale : Où et son rayon, Quand, « Pas encore
  dans mon calendrier ». Le rayon cherche dans un cercle autour de la commune (BAN +
  `events_within`) ; une commune introuvable retombe sur le texte.
- `Podium.tsx` — « Les éclaireurs du mois » : qui a ajouté le plus de festivals (`lib/scouts.ts`).
- `MonthStrip.tsx` — la frise des mois (?mois), cadenas au-delà de l'horizon gratuit.
- `TopRail.tsx` — « Les plus suivis », grands numéros derrière les affiches.
- `WorldGrid.tsx` — « Parcourir par univers », aux couleurs des fausses affiches.
- `LaterTeaser.tsx` — en gratuit, ce que l'horizon cache et le bouton vers l'Éclaireur.
- `CategoryChips.tsx` — « Tout » et les catégories dans leurs couleurs (avec une recherche).
- `EventRail.tsx` — une rangée de cartes qui glisse à l'horizontale, avec ses flèches.
- `ExploreCard.tsx` — une carte : affiche, « Nouveau », étoile « Repérer », amis qui y vont.
- `SearchResults.tsx` — titre, onglets, grille des festivals, cartes d'exposants (Suivre), festivals
  passés (plus récent d'abord ; « Quand » → Passés ne montre qu'eux).
- `useExplorer.ts` — le chargement de l'accueil (mur, plus suivis, récents, compteur, podium) et de
  la recherche, Repérer et Suivre.
- `useExploreNews.ts` — la pastille de la navigation : les festivals ajoutés depuis la dernière
  ouverture d'Explorer (`users.explore_seen_at`).

La logique pure vit dans `lib/explorer.ts` (titre, motif de recherche, fenêtre « Quand »).
