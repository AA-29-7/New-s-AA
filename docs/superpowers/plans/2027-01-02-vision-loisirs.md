# Vision, loisirs créatifs : Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dossiers créatifs, créations et idée du mois dans la Vision.

**Architecture:** Logique pure dans `src/modules/vision/hobbies.ts`, magasin `hobbiesStore.ts` sur les
collections existantes, écrans `Hobbies.tsx` (section) et `FolderPage.tsx` (sous-route).

**Tech Stack:** React 19, react-router, TypeScript, Firestore via `src/lib/data`, Vitest.

**Spec:** `docs/superpowers/specs/2027-01-02-vision-loisirs-design.md`

## Global Constraints

- Ne toucher qu'à `src/modules/vision/`, ses tests, et `tokens.css` si une couleur manque.
- Aucun appel Firebase hors de `src/lib/data/` ; aucune couleur, rayon ni espacement en dur.
- Dépôt public : rien de personnel ; seules des listes génériques de loisirs.
- 20 points par création faite datée `>= COUNT_FROM` ('2027-01-01') ; cœurs 0 à 5.

## Review Focus

1. Second appareil ou hors ligne : aucune écriture ne remplace ni ne ressuscite un dossier ou une photo.
2. Retirer un dossier : rien d'orphelin ; refusé sans connexion.
3. Le niveau n'est pas affiché tant que les créations chargent (pas de niveau qui chute).
4. Adresse d'un dossier supprimé ou inconnu : retour à la Vision.
5. Noms vides, très longs ou en double : refusés ou renvoyés à la ligne, sans débordement.

---

### Task 1: Logique

**Files:** Create `src/modules/vision/hobbies.ts` ; Test `tests/unit/hobbies.test.ts`

**Interfaces:** Produces
`Folder = { id: string; name: string; emoji: string; color: StickerColor; order: number }`,
`Creation = { id: string; folderId: string; title: string; done: boolean; date: string; comment: string; hearts: number; order: number }`,
`FOLDER_IDEAS: { name: string; emoji: string }[]` (au moins 20, sans doublon),
`monthIdea(month: string /* 'YYYY-MM' */, taken: string[]): { name: string; emoji: string } | undefined`,
`creationPoints(all: Creation[]): number`, `split(all: Creation[], folderId: string): { done: Creation[]; todo: Creation[] }`,
`folderColor(index: number): StickerColor`.

- [ ] **Step 1: tests** : `monthIdea` est stable dans le mois, change entre '2027-01' et '2027-02', n'est
  jamais dans `taken` (casse et accents ignorés), `undefined` si tout est pris ; `creationPoints`
  compte 20 par création faite de 2027, 0 pour une idée ou une date de 2026 ; `split` : faites de la
  plus récente à la plus ancienne, idées dans l'ordre d'ajout, autres dossiers exclus.
- [ ] **Step 2:** `npx vitest run tests/unit/hobbies.test.ts` → FAIL (module absent).
- [ ] **Step 3:** écrire `hobbies.ts`.
- [ ] **Step 4:** même commande → PASS. **Step 5:** commit « Vision : logique des loisirs ».

### Task 2: Magasin

**Files:** Create `src/modules/vision/hobbiesStore.ts` ; Test `tests/vision-rules.test.ts` (ajout)

**Interfaces:** Consumes Task 1, `useCollection('vision', { metadata: true })`, `usePhotos(id)`.
Produces `useHobbies()` : `{ folders, creations, loading, synced, day, idea, createFolder(name, emoji),
renameFolder(id, name), removeFolder(id): Promise<boolean>, add(folderId, title), update(id, patch),
toggle(creation), remove(creation), passIdea() }`. Identifiants `<uid>_f_…`, `<uid>_c_…`,
`<uid>_idea` (`{ month }`), photos `<uid>_p_<creationId>_0`.

- [ ] **Step 1: test de règles** : le propriétaire écrit et supprime `<uid>_f_x` et `<uid>_c_x` privés ;
  l'autre membre ne les lit pas. `npm test` → PASS attendu sans changer les règles (garde-fou).
- [ ] **Step 2:** écrire le magasin : même garde `ready` que `useVision` ; `removeFolder` renvoie `false`
  sans liste confirmée par le serveur, sinon supprime photos puis créations puis dossier ;
  `remove` supprime aussi la photo. `npm run build` → OK. Commit « Vision : enregistrement des loisirs ».

### Task 3: Écrans, points et parcours

**Files:** Create `Hobbies.tsx`, `FolderPage.tsx`, `CreationSheet.tsx` ; Modify `index.tsx`
(routes `''` et `loisirs/:folderId`, points + `creationPoints`, niveau masqué pendant le chargement), `vision.css`.

**Interfaces:** Consumes `useHobbies`, `usePhotos`, `sweetWord`, `Sheet`, `DraftInput`, `CheckCircle`, `Sticker`.

- [ ] **Step 1:** écrire les écrans selon la spec (dossier inconnu → `Navigate to="/vision"`).
- [ ] **Step 2:** `npm run build` et `npm test` → OK.
- [ ] **Step 3: parcours navigateur** (émulateur, 390 px et 1240 px) : créer un dossier, ajouter une
  idée, la cocher (+20), cœurs, commentaire, photo, rechargement, idée du mois ajoutée puis passée,
  suppression d'un dossier, adresse inconnue, l'autre compte ne voit rien, aucune erreur console.
- [ ] **Step 4:** commit « Vision : loisirs créatifs » et push.
