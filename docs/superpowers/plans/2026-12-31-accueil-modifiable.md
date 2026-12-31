# Accueil modifiable (lot 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chacun déplace, retire, remet et redimensionne les blocs de son accueil.

**Architecture:** La disposition (`order`, `hidden`, `band`) est calculée par des fonctions pures et gardée dans
`userPrefs/home_<uid>`. `Home` rend une liste de blocs dans un seul conteneur ; un bloc ne change jamais de
parent (pas de remontage pendant un glissement).

**Tech Stack:** React 19, TypeScript, Firestore via `src/lib/data/`, Vitest, Playwright. Aucune dépendance ajoutée.

**Spec:** `docs/superpowers/specs/2026-12-31-accueil-modifiable-design.md`

## Global Constraints
- Aucun fichier de `src/modules/` modifié ; aucun appel Firebase hors de `src/lib/data/` ; aucune règle modifiée.
- Aucune couleur, aucun rayon ni espacement en dur. Cibles tactiles ≥ 44 px. Français, tutoiement.
- `prefers-reduced-motion` : pas de tremblement.
- Sans réglage enregistré, l'accueil sur téléphone est identique à aujourd'hui.

## Review Focus
1. Réglage enregistré avec un bloc qui n'existe plus, ou un module apparu depuis : l'inconnu est ignoré, le nouveau apparaît. (Tâche 1)
2. Valeurs mal formées en base (pas un tableau, doublons) : disposition par défaut, sans plantage. (Tâche 1)
3. Tout retiré : l'accueil garde la salutation, « ✎ Modifier » et « + Ajouter ». (Tâche 3)
4. En mode Modifier, toucher une carte ou une case ne navigue pas et ne coche rien. (Tâche 3)
5. Glissement interrompu (appel, second doigt, `pointercancel`) : pas de bloc resté « en l'air », dernier ordre gardé. (Tâche 3)

---

### Task 1: Disposition (logique pure)

**Files:** Create `src/shared/home/layout.ts` ; Test `tests/unit/home-layout.test.ts`

**Interfaces (Produces):**
- `type Saved = { order?: unknown; hidden?: unknown; band?: unknown }`
- `type Layout = { order: string[]; hidden: string[]; band: string[] }`
- `resolve(saved: Saved | undefined, defaults: string[]): Layout` — `order` contient chaque id de `defaults` une fois.
  Un id absent du réglage s'insère après son prédécesseur dans `defaults` (en tête s'il n'en a pas).
- `move(order: string[], id: string, to: number): string[]` — `to` borné ; id inconnu → inchangé.
- `toggle(list: string[], id: string): string[]`

- [ ] **Step 1: Tests** — avec `D = ['recap','quest','habitudes','carnet','fact']` :
  - `resolve(undefined, D)` → `{ order: D, hidden: [], band: [] }`.
  - `resolve({order:['fact','disparu','quest','recap','habitudes','carnet']}, D).order` → `['fact','quest','recap','habitudes','carnet']`.
  - nouveau bloc : `resolve({order:['fact','habitudes','quest','recap']}, D).order` → `['fact','habitudes','carnet','quest','recap']`.
  - mal formé : `resolve({order:'x', hidden:[1,'fact','fact'], band:null}, D)` → `{ order: D, hidden: ['fact'], band: [] }`.
  - `move(D,'fact',0)` → `['fact','recap','quest','habitudes','carnet']` ; `move(D,'recap',99)` finit par `'recap'` ; `move(D,'rien',0)` → `D`.
  - `toggle(['a'],'a')` → `[]` ; `toggle([], 'a')` → `['a']`.
- [ ] **Step 2:** `npm run test:unit` → échec (module absent).
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm run test:unit` → tout passe.
- [ ] **Step 5:** Commit « Accueil modifiable : disposition ».

### Task 2: Accueil en blocs, réglage appliqué

**Files:** Create `src/shared/home/useHomeLayout.ts`, `src/shared/home/home.css` ; Modify `src/shared/components/Home.tsx`, `src/shared/styles/shell.css` (styles d'accueil devenus inutiles)

**Interfaces:**
- Consumes: `resolve`, `Layout`, `useCollection`, `useRepo`, `useScope`.
- Produces: `useHomeLayout(defaults: string[]): { layout: Layout; save(next: Layout): void }` — document
  `home_<uid>`, `ownerId: uid`, `visibility: 'private'`, erreurs vers `reportDataError('userPrefs', e)`.
  Dans `Home` : `blocks: { id: string; label: string; node: ReactNode; resizable: boolean }[]`, dans l'ordre par
  défaut `recap, quest, <modules avec TodayCard>, <autres modules>, fact` (`label` = celui du module, « Récaps », « Quête du mois », « Fun fact »).

**Rendu :** un conteneur `.hgrid` (mobile : `flex-wrap`, bloc 100 %, `.hblock--petit` `flex: 1 1 140px` comme
`.tile` aujourd'hui ; ≥ 900 px : `columns: 2`, blocs `inline-block`, `break-inside: avoid`, petits à demi-largeur).
Chaque bloc : `div.hblock[data-id]` > `div.hblock__body`. Un corps vide (`:empty`) ne laisse pas d'espace hors mode Modifier.

- [ ] **Step 1:** Avant de modifier, capturer l'accueil actuel (émulateurs, deux comptes, 390 et 1240 px).
- [ ] **Step 2:** Implémenter.
- [ ] **Step 3:** `npm run test:unit && npm run build` → succès ; nouvelles captures : identiques à 390 px.
- [ ] **Step 4:** Commit « Accueil modifiable : blocs et réglage ».

### Task 3: Mode Modifier

**Files:** Create `src/shared/home/HomeBlock.tsx`, `src/shared/home/useDragOrder.ts` ; Modify `Home.tsx`, `home.css`

**Interfaces:**
- Consumes: `useHomeLayout`, `move`, `toggle`, `Sheet`.
- Produces: `useDragOrder(order: string[], onDrop: (order: string[]) => void): { order: string[]; dragging?: string; handleProps(id: string): ButtonHTMLAttributes<HTMLButtonElement> }`.

**Comportement :** en-tête : « ✎ Modifier » / « Terminé ». En mode Modifier : « Glisse ⠿ pour déplacer » ;
corps `inert` ; sur chaque bloc « − » (`aria-label="Retirer {label}"`), poignée ⠿ (`aria-label="Déplacer {label}"`,
`touch-action: none`), et pour les redimensionnables un bouton « Petit » / « Bande » ; corps vide → nom du bloc
dans un cadre en pointillés ; « + Ajouter » ouvre une feuille listant les blocs retirés (vide : « Tous les blocs sont déjà là. »).
Glisser : `setPointerCapture` sur la poignée ; au mouvement, `elementFromPoint` → `[data-id]` survolé, ordre
provisoire par `move` ; défilement quand le doigt est à moins de 80 px d'un bord ; `pointerup` enregistre,
`pointercancel` aussi ; flèches ↑ ↓ sur la poignée.

- [ ] **Step 1:** Écrire le parcours Playwright (tactile, 390 px) qui échoue : Modifier → retirer Bobine → la remettre →
  passer Menu en Bande → glisser le fun fact en tête (CDP `Input.dispatchTouchEvent`) → Terminé → recharger : tout est
  gardé ; l'autre compte est inchangé ; tout retirer laisse « ✎ Modifier » ; en mode Modifier, toucher une carte ne change pas l'URL ;
  un `touchCancel` en cours de glissement ne laisse aucun `.is-dragging`.
- [ ] **Step 2:** L'exécuter → échec (pas de bouton « Modifier »).
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test && npm run build`, puis le parcours (390 px tactile et 1240 px souris, clair et sombre) → succès, aucune erreur console.
- [ ] **Step 5:** Commit « Accueil modifiable : mode Modifier » et `git push -u origin claude/loving-hamilton-uc1e98`.
