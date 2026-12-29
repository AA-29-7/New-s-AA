# Habitudes V1 Implementation Plan

> Exécution : dans la session, tâche par tâche (superpowers:executing-plans).

**Goal:** faire évoluer le module Habitudes (4 types, `habitChecks`, joker, points, duel).
**Architecture:** calculs purs dans `logic.ts`, données via `store.ts` et `src/lib/data/`, écrans existants adaptés.
**Tech Stack:** React, TypeScript, Firestore, Vitest.
**Spec:** `docs/superpowers/specs/2026-12-27-habitudes-gamification-design.md`

## Global Constraints
- Aucun appel Firebase hors `src/lib/data/` ; tokens CSS seulement ; aucun autre module modifié.
- Aucune donnée ni règle existante supprimée : `habitLogs` et `habitGoals` restent dans les
  règles et l'export (écart à la spec : note « ne rien supprimer d'Habitudes »).

## Review Focus
1. Ancien document `habits` sans `type` : ignoré, aucun écran cassé.
2. Habitude créée aujourd'hui : pas de saisie la veille.
3. Compteur corrigé à la baisse : points recalculés.
4. Habitude commune cochée par un seul : aucune réussite.
5. Semaine à cheval sur deux mois : joker du mois du dimanche.

## Tasks
1. **Calculs** (`types.ts`, `logic.ts`, `tests/unit/habitudes.test.ts`) : `periods`, `streaks`,
   `points`, `teamScore`, `teamLevel`, `duelScore`, `canCheckDate`. Vérif : `npm run test:unit`.
2. **Données et règles** (`store.ts`, `data/demo.ts`, `lib/data/types.ts`, `firestore.rules`,
   `tests/habit-rules.test.ts`). Vérif : `npm test`.
3. **Écrans** (`parts/`, `screens/`, `habitudes.css`, `index.tsx`). Vérif : `npm run build`.
4. **Vérification dans le navigateur** avec les émulateurs, y compris hors connexion.
5. **Docs** (`docs/decisions.md`, READMEs), commit, push.
