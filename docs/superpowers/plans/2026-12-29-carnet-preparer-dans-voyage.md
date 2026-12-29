# Préparer dans le voyage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La préparation d'un voyage se fait dans la fiche de ce voyage, et l'onglet « Préparer » disparaît.

**Architecture:** La fiche voyage gagne une section « Préparation » (le contenu actuel de `PrepScreen`, sans le choix du voyage). La section affichée se lit dans l'adresse (`?section=`), les étapes passent sous `/carnet/voyages/:tripId/preparer/:stepId`, et les anciennes adresses redirigent. Aucune donnée ne change.

**Tech Stack:** React 19, react-router-dom 7, TypeScript, Vitest (environnement `node`, pas de tests de composants).

**Spec:** la section « Conception » ci-dessous (demande du 2026-12-29 : « passe la feature préparer au sein même du voyage »).

## Conception

- Fiche voyage, puces sur téléphone : **Préparation · Dépenses · Itinéraire · Souvenirs**. Sur ordinateur, la préparation est au-dessus des autres colonnes.
- « Préparation » n'existe que pour un voyage gérable, non archivé ni annulé, non terminé, qui a une préparation (idées comprises).
- Section ouverte par défaut : « Préparation » avant le départ (et pour une idée), « Dépenses » pendant et après.
- Créer un voyage (« Nos voyages », Accueil) ouvre sa fiche.
- Navigation du Carnet : Accueil, Voyages, Discover.
- Retiré avec l'ancien écran : les puces de choix du voyage et le bouton « Partager · Available soon » de Préparer.

## Global Constraints

- Ne toucher qu'à `src/modules/carnet/`, `tests/unit/` et `docs/`. Ne rien changer à `src/modules/habitudes/`.
- Aucun appel direct au SDK Firebase hors de `src/lib/data/`.
- Jamais de couleur, rayon ou espacement en dur : tokens `--color-*`, `--radius-*`, `--space-*`.
- Textes de l'interface en français.
- Aucune migration : `trips` et `tripPreps` gardent leur forme.
- Branche `claude/brave-gauss-uuirwy` (avancée sur `origin/preprod`) ; jamais de push sur `main`, pas de fusion sans demande.
- Avant la première tâche : `npm ci`.

## Review Focus

1. Ancienne adresse gardée sur le téléphone (`/carnet/preparer/...`, y compris vers un voyage passé ou supprimé) : on arrive sur un écran utile, sans page blanche ni boucle.
2. Voyage perso de l'autre, archivé, annulé ou terminé, avec `?section=prep` : pas de préparation, la fiche s'ouvre sur « Dépenses ».
3. Jour du départ : la fiche s'ouvre sur « Dépenses », la préparation reste accessible.
4. Ouvrir une étape puis revenir, ou dupliquer un voyage depuis sa fiche : la bonne section et le bon voyage, sans section héritée de l'écran précédent.
5. Voyage sans préparation (repris d'un import) : ni puce « Préparation » ni carte vide.

---

### Task 1 : Adresses et choix de la section

**Files:**
- Create: `src/modules/carnet/paths.ts`, `src/modules/carnet/sections.ts`
- Modify: `src/modules/carnet/logic.ts` (`preparableIds`), `src/modules/carnet/parts/common.tsx` (`BASE` vient de `paths.ts`, toujours réexporté)
- Test: `tests/unit/sections.test.ts`

**Interfaces:**
- Produces (`paths.ts`) : `BASE = '/carnet'` ; `tripPath(id: string, section?: Section): string` ; `stepPath(tripId: string, stepId: string): string`
- Produces (`sections.ts`) : `type Section = 'prep' | 'dep' | 'itin' | 'souv'` ; `tripSections(prepable: boolean): { id: Section; label: string }[]` ; `pickSection(asked: string | null, trip: Trip, prepable: boolean, today: Date): Section`
- Produces (`logic.ts`) : `canPrepare(t: Trip, today: Date, me: Person): boolean` (pas de `state`, pas `isPast`, `canManage`), utilisé par `preparableIds`

- [ ] **Step 1 : écrire les tests**

```ts
const today = new Date(2026, 11, 29)
const futur = newTrip('a', 'Oslo', 'both', '2027-03-25', '2027-04-02')
const jourJ = newTrip('b', 'Rome', 'both', '2026-12-29', '2027-01-02')
const idee = newTrip('c', 'Japon', 'both')
const passe = newTrip('d', 'Porto', 'both', '2025-01-01', '2025-01-03')

it('adresses', () => {
  expect(tripPath('a')).toBe('/carnet/voyages/a')
  expect(tripPath('a', 'prep')).toBe('/carnet/voyages/a?section=prep')
  expect(stepPath('a', 'vols')).toBe('/carnet/voyages/a/preparer/vols')
})
it('qui se prépare', () => {
  expect([futur, jourJ, idee, passe].map((t) => canPrepare(t, today, 'alex'))).toEqual([true, true, true, false])
  expect(canPrepare({ ...futur, state: 'archive' }, today, 'alex')).toBe(false)
  expect(canPrepare({ ...futur, state: 'annule' }, today, 'alex')).toBe(false)
  expect(canPrepare({ ...futur, owner: 'antoine' }, today, 'alex')).toBe(false)
})
it('section par défaut', () => {
  expect(pickSection(null, futur, true, today)).toBe('prep')
  expect(pickSection(null, idee, true, today)).toBe('prep')
  expect(pickSection(null, jourJ, true, today)).toBe('dep')
  expect(pickSection(null, passe, false, today)).toBe('dep')
})
it('section demandée', () => {
  expect(pickSection('souv', futur, true, today)).toBe('souv')
  expect(pickSection('prep', jourJ, true, today)).toBe('prep')
  expect(pickSection('prep', passe, false, today)).toBe('dep')
  expect(pickSection('nimporte', futur, true, today)).toBe('prep')
})
it('puces', () => {
  expect(tripSections(true).map((s) => s.label)).toEqual(['Préparation', 'Dépenses', 'Itinéraire', 'Souvenirs'])
  expect(tripSections(false).map((s) => s.id)).toEqual(['dep', 'itin', 'souv'])
})
```

- [ ] **Step 2 :** `npx vitest run tests/unit/sections.test.ts` → FAIL (modules absents).
- [ ] **Step 3 :** écrire les fonctions. `pickSection` : la section demandée si elle est dans `tripSections(prepable)` ; sinon `prep` si `prepable && tripDay(trip, today) === null` ; sinon `dep`.
- [ ] **Step 4 :** `npm run test:unit` → PASS.
- [ ] **Step 5 :** commit « Carnet : adresses et sections de la fiche voyage ».

### Task 2 : La préparation dans la fiche voyage

**Files:**
- Create: `src/modules/carnet/parts/Preparation.tsx`, `src/modules/carnet/screens/PrepRedirect.tsx`
- Modify: `screens/TripScreen.tsx`, `screens/StepScreen.tsx`, `index.tsx` (routes)
- Delete: `screens/PrepScreen.tsx`

**Interfaces:**
- Consumes : tout ce que produit la tâche 1.
- Produces : `Preparation({ trip, prep }: { trip: Trip; prep: PrepTrip })` ; `STATUS_LABEL` exporté par `Preparation.tsx` ; `PrepRedirect()`

- [ ] **Step 1 :** `Preparation.tsx` reprend de `PrepScreen` la barre « Budget prévu » (jauge et anneau n/9), `AboutTrip`, `SearchLinks` et la grille des 9 étapes, liées par `stepPath`. Sans en-tête, puces de voyages, encart « Une idée » (la fiche a déjà « On part ! ») ni feuille de création.
- [ ] **Step 2 :** `TripScreen` :
  - `prep = carnet.state.preps[trip.id]` ; `prepable = !!prep && canPrepare(trip, new Date(), me)` ;
  - `section = pickSection(params.get('section'), trip, prepable, new Date())`, sans `useState` ; une puce fait `setParams({ section }, { replace: true, state: location.state })` ;
  - puces = `tripSections(prepable)` ; `<Preparation key={trip.id}>` avant la grille `.carnet__grid`, affichée si `prepable && (desktop || section === 'prep')` ;
  - retirer le lien « Voir la préparation › ».
- [ ] **Step 3 :** `StepScreen` : lien retour vers `tripPath(prep.id, 'prep')`, libellé `‹ {prep.name}` ; sans préparation ou sans étape, rediriger vers `tripPath(tripId)` ; importer `STATUS_LABEL` de `../parts/Preparation`.
- [ ] **Step 4 :** routes. Ajouter `voyages/:tripId/preparer/:stepId` → `StepScreen`. Les trois routes `preparer`, `preparer/:tripId`, `preparer/:tripId/:stepId` → `PrepRedirect`, en `replace` : avec `stepId` vers `stepPath` ; avec `tripId` seul vers `tripPath(tripId, 'prep')` ; sans rien, après chargement, vers le `nextTrip` s'il a une préparation et passe `canPrepare`, sinon vers le premier voyage qui le fait, sinon `${BASE}/voyages`. Un identifiant inconnu retombe sur la redirection existante de `TripScreen` vers « Nos voyages ».
- [ ] **Step 5 :** `npm run test:unit && npm run build` → tout passe.
- [ ] **Step 6 :** commit « Carnet : préparer depuis la fiche du voyage ».

### Task 3 : Entrées, navigation et documentation

**Files:**
- Modify: `index.tsx` (`CARNET_NAV`), `screens/HomeScreen.tsx`, `screens/TripsScreen.tsx`, `screens/OnsiteScreen.tsx`, `parts/common.tsx`, `parts/TripActions.tsx`, `store.ts`, `carnet.css` (styles devenus inutiles seulement), `README.md` du module, `docs/decisions.md`

**Interfaces:**
- Consumes : `tripPath`, `stepPath` (tâche 1).

- [ ] **Step 1 :** retirer l'entrée « Préparer » de `CARNET_NAV`.
- [ ] **Step 2 :** `HomeScreen` : hero et frise « prochain » → `tripPath(next.id)` ; cartes « À préparer » (« Voir les 9 étapes › ») et « Budget » → `tripPath(id, 'prep')` ; « Ouvrir l'étape » → `stepPath(id, step.id)` ; sans voyage à préparer, lien → `${BASE}/voyages` ; après création → `tripPath(id)`.
- [ ] **Step 3 :** `TripsScreen` : la `TripSheet` de « + Voyage » reçoit `onSaved={(id) => navigate(tripPath(id))}`.
- [ ] **Step 4 :** `usePrepareOffer` et la duplication dans `TripActions` → `tripPath(id, 'prep')`.
- [ ] **Step 5 :** retirer `prepOrder` de `store.ts` (seul l'ancien écran le lisait ; `preparableIds` reste si `PrepRedirect` s'en sert, sinon le supprimer avec son test). `OnsiteScreen` : « dans Préparer » → « dans la préparation du voyage ».
- [ ] **Step 6 :** `grep -rn "preparer\|Préparer" src/modules/carnet` → ne restent que les routes, `stepPath`, `PrepRedirect` et les boutons « Préparer ce voyage » / « Préparer ».
- [ ] **Step 7 :** README du module (liste des écrans) et entrée datée dans `docs/decisions.md` reprenant la section « Conception » et notant que la maquette avec onglet « Préparer » est remplacée.
- [ ] **Step 8 :** `npm test && npm run build` → tout passe.
- [ ] **Step 9 :** vérification à l'écran avec les émulateurs (`auth,firestore`, projet `demo-test`, `VITE_USE_EMULATORS=true`), en largeur téléphone et ordinateur : créer un voyage, ouvrir une étape, revenir, ouvrir une ancienne adresse. Si la connexion n'est pas reproductible en local, le dire et lister ces mêmes gestes à faire sur la préprod.
- [ ] **Step 10 :** commit « Carnet : l'onglet Préparer disparaît », puis `git push -u origin claude/brave-gauss-uuirwy`.
