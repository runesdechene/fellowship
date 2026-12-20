# features/moments — « Ça bouge »

La rangée des moments du réseau, sous la pile du copilote (`/`). Née sur le tableau de bord
(01/12/2026), gardée quand le copilote l'a remplacé (20/12/2026).

- `MomentsSection.tsx` — la rangée défilante, ses flèches, « Voir les autres ».
- `MomentCard.tsx` — les cartes : une affiche, un avis, une arrivée.
- `useMoments.ts` — les données, et « Suivre » sur une arrivée.
- `useArrivalLook.ts` — la teinte d'une carte d'arrivée, tirée de l'image de l'exposant.
