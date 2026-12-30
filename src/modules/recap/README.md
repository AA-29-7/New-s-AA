# Récap

« Wrapped » du mois et de l'année : `/recap/AAAA-MM` et `/recap/AAAA`. Lecture seule, rien n'est stocké.

- `period.ts` : périodes et dates d'affichage sur l'accueil.
- `habits.ts`, `games.ts`, `outings.ts` : chiffres (habitudes, quête et bingo, voyages et menu).
- `cards.ts` : des chiffres aux cartes ; une carte sans donnée n'existe pas.
- `useRecap.ts` : seule lecture de la base. **Jamais le Journal.**
- `RecapView.tsx` : affichage, sans accès aux données.

Tests : `tests/unit/recap.test.ts`. Spec : `docs/superpowers/specs/2026-12-30-recap-mensuel-design.md`.
