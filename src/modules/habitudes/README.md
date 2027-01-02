# Module Habitudes

Habitudes de chacun et communes, séries, récaps, duel et objectifs.
Spécification : `docs/design/habitudes/README.md` ; planche :
`docs/design/prototypes/Habitudes.dc.html` (et le prototype du QG).

- `index.tsx` : page du module, carte « Aujourd'hui » de l'accueil, résumé.
- `screens/` : page et onglets Aujourd'hui (ou Hier), Scores, Objectifs.
- `parts/` : ligne d'habitude, saisie de quantité, cartes des scores, feuilles (fiche, formulaire, catégories, séries).
- `bingo.ts` : bingo du mois, à partir de janvier 2027 (collection `habitBingos`).
- `drink.ts` : verre à remplir et emoji au choix.
- `logic.ts` : règles pures (périodes, joker, séries, points, duel), testées dans
  `tests/unit/habitudes.test.ts` ; `types.ts` : modèle.
- `store.ts` : données Firestore (`habits`, `habitChecks`, `habitCategories`) via `src/lib/data/` ;
  `data/demo.ts` : démo, semée seulement si `VITE_SEED_DEMO=true`.
- Règles de sécurité testées dans `tests/habit-rules.test.ts`.

Spec : `docs/superpowers/specs/2026-12-27-habitudes-gamification-design.md`.

À faire : envoi réel des rappels, réordonner les catégories, badges et récompenses.
