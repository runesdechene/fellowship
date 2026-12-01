# features/dashboard — le tableau de bord

L'écran de la maquette, et l'entrée de la V2 (`/`). `useDashboard` charge et prépare tout ;
les composants ne font qu'afficher.

- `Dashboard.tsx` — l'écran : assemble les blocs.
- `useDashboard.ts` — les données : participations, amis, registre des bilans → `DashboardData`.
- `CommunitySummary.tsx` — la communauté : amis, abonnés, demandes d'ami en attente.
- `MomentsSection.tsx` — « Ça bouge » : la rangée des moments du réseau ; `MomentCard.tsx` ses cartes, `useMoments.ts` ses données.
- `ActionBanner.tsx` — la bande qui réclame le dernier bilan.
- `PaymentBanner.tsx` — la même bande quand le dernier paiement a échoué : vers l'espace Stripe.
- `SeasonChart.tsx` — la frise des mois.
- `NextDateCard.tsx` — la prochaine date.
- `UpcomingCard.tsx` — les dates suivantes.
- `SettlementsSection.tsx` — « À régler ».
- `ReportsSection.tsx` — « Mes bilans ».
- `FirstDateCard.tsx` — « Ton premier festival » : la prochaine date quand il n'y en a aucune.
- `EmptyInvite.tsx` — un bloc vide en squelettes qui dit ce qu'il montrera (Pour toi, Mes bilans).
- `SuggestionsSection.tsx` — « Pour toi » : les festivals proches de ceux qu'il fait (Pro), le nombre trouvé (gratuit).
- `useSuggestions.ts` — les suggestions de l'acteur actif, et « Pas pour moi ».
