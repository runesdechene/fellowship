# features/reporting

La zone Reporting : l'e-reporting B2C d'une enseigne, envoyé à SuperPDP (obligatoire au
01/09/2027). Zone à part, comme l'administration : on y entre par le sélecteur d'identité, si
l'enseigne active a une ligne dans `reporting_entreprises`. Facturée 4 € HT par mois.
Maquettes Figma, page « Reporting » : Décades (2795:233), Récap (2814:467), Réglages (2803:233).

- `ReportingRoute.tsx` — la garde : l'enseigne active doit avoir le reporting.
- `useReportingAccess.ts` — les enseignes de la personne qui ont le reporting.
- `DecadesPage.tsx` — `/reporting` : le titre, À traiter, les décades du mois, les journées, les sources.
- `useReporting.ts` — charge la page Décades ; valide une journée à vérifier.
- `ReportingTodo.tsx` — les journées bloquées et celles qui attendent une source.
- `DecadeCard.tsx` — une décade en carte. `DaysTable.tsx` — ses journées.
- `DaySales.tsx` — les ventes d'un jour déplié, et « Facturée à un pro ».
- `ReportingSources.tsx` — le dernier relevé de chaque source, et SuperPDP.
- `DayMark.tsx` — la forme d'un jour (coche, point d'exclamation, demi-cercle, tiret, cercle).
- `FluxPage.tsx` — `/reporting/flux?mois=` : le rapprochement ventes et versements, version B de la
  maquette (01/12/2026). `FluxBridge.tsx` — le pont d'une source. `FluxDays.tsx` — le mois jour par
  jour. `useFlux.ts` le charge de `reporting-flux`.
  `FluxMissing.tsx` — la liste permanente de ce qui n'est pas pris en compte. `pages.tsx` — les adresses de la zone.
- `RecapPage.tsx` — `/reporting/recap?mois=` : l'e-mail du mois à l'expert-comptable, tel qu'il part.
  `useRecap.ts` — le charge et l'envoie.
  `EmailSetting.tsx` — le champ d'adresse, partagé avec les Réglages.
  `RecapSend.tsx` — le bouton « Envoyer » et sa confirmation. `RecapStatus.tsx` — la
  pastille « Envoyé le… » du mois.
- `ReportingSettingsPage.tsx` — `/reporting/reglages`. `useReportingSettings.ts` — lit et écrit.

Le calcul (décades, échéances, état d'un jour, montants) vit dans `lib/reporting.ts`, testé seul.
Le serveur : `reporting-quotidien` lit les sources, écrit les journées et envoie à SuperPDP (bac à
sable seulement), `reporting-vente-pro` marque une vente facturée à un pro,
`reporting-suivi` lit ce que l'administration a répondu, `reporting-recap` prépare l'aperçu du récap
(le même code que l'e-mail du 11 : `_shared/reporting-recap.ts`). La conception est dans
`E-Repporting Imperial/conception.md`.
