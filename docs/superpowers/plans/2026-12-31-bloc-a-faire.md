# Bloc « À faire » (lot 3a) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un bloc d'accueil qui liste ce qui m'attend, plus mes propres choses à faire.

**Architecture:** Des fonctions pures décident des lignes. La carte vit dans `src/app/` (elle lit plusieurs
modules) et `Home` la reçoit en propriété, comme les récaps. Mes trucs sont des documents `userPrefs`.

**Tech Stack:** React 19, TypeScript, `src/lib/data/`, Vitest, Playwright. Aucune dépendance ajoutée.

**Spec:** `docs/superpowers/specs/2026-12-31-bloc-a-faire-design.md`

## Global Constraints
- Aucun fichier de `src/modules/` modifié ; aucun appel Firebase hors de `src/lib/data/` ; aucune règle modifiée.
- Aucune couleur, aucun rayon ni espacement en dur. Cibles tactiles ≥ 44 px. Français, tutoiement.
- Mes trucs : `ownerId` = moi, `visibility: 'private'`.

## Review Focus
1. Données encore en chargement : ni « Rien ne t'attend », ni fausse ligne « Prévoir le repas ». (Tâche 2)
2. Texte vide ou espaces, double appui sur « + », Entrée : zéro ou un seul truc. (Tâche 2)
3. Texte très long ou sans espace : la ligne passe à la ligne, les boutons restent visibles. (Tâche 2)
4. Autre compte : ne voit jamais mes trucs. (Tâche 2)
5. Accueil déjà réorganisé ou carte en mode Modifier : le bloc apparaît en haut ; rien ne se coche. (Tâche 2)

---

### Task 1: Les lignes (logique pure)

**Files:** Create `src/shared/todo/logic.ts` ; Test `tests/unit/todo.test.ts`

**Interfaces (Produces):**
- `type Line = { id: 'choose'|'answer'|'retry'|'check'|'review'|'habits'|'meal'|string; label: string; to: string | 'quest' }`
- `type Input = { me: Person; day: number; isLastDay: boolean; chooser: Person; quest?: Quest; habitsLeft: number; mealPlanned: boolean; recaps: { key: string; title: string }[] }`
- `autoLines(input: Input): Line[]` — ordre : quête, habitudes, repas, récaps.
- `type Todo = { id: string; text: string; doneOn: string | null; createdAt: string }`
- `visibleTodos(items: Todo[], today: string): Todo[]` — non faits et faits aujourd'hui, par `createdAt` croissant.

- [ ] **Step 1: Tests**, un cas par ligne du tableau de la spec, présent puis absent :
  - rien (`habitsLeft: 0, mealPlanned: true, recaps: [], day: 10`, sans quête) → `[]`.
  - `day: 3`, sans quête, `chooser: me` → `['choose']` ; `chooser: other` → `[]` ; `day: 8` → `[]`.
  - quête `proposed` par l'autre → `answer`, « Répondre au défi d’Antoine » ; proposée par moi → `[]`.
  - `refused` et `chooser: me` → `retry` ; `accepted` sans coche → `check` ; coché → `[]`.
  - `accepted`, `isLastDay`, sans bilan → `check` et `review`.
  - `habitsLeft: 1` → « 1 habitude à cocher » ; `3` → « 3 habitudes à cocher » ; `to: '/habitudes'`.
  - `mealPlanned: false` → `meal`, `to: '/menu'`.
  - récap `{ key: '2026-12', title: 'Le récap de décembre' }` → « Regarder le récap de décembre », `to: '/recap/2026-12'`.
  - `visibleTodos` : fait hier exclu, fait aujourd'hui gardé, ordre par `createdAt`, document sans `text` ignoré.
- [ ] **Step 2:** `npm run test:unit` → échec (module absent).
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm run test:unit` → tout passe.
- [ ] **Step 5:** Commit « À faire : les lignes ».

### Task 2: La carte sur l'accueil

**Files:** Create `src/app/TodoCard.tsx`, `src/shared/todo/useTodos.ts`, `src/shared/todo/todo.css` ; Modify
`src/app/App.tsx`, `src/shared/components/Home.tsx`, `docs/design/CHARTE_GRAPHIQUE.md` (§9, ordre de l'accueil)

**Interfaces:**
- Consumes: `autoLines`, `visibleTodos` ; `useQuests()` ; `useHabitsData`, `todayHabits`, `doneOn` (Habitudes) ;
  `useMenu().meal(iso, 'soir')` (Menu) ; `entriesFor`, `useSeen().isAway` (récaps).
- Produces: `useTodos(): { todos: Todo[]; loading: boolean; add(text: string): void; toggle(t: Todo): void; remove(id: string): void }`
  — documents `userPrefs`, id `todo_<uid>_<base36>`, erreurs vers `reportDataError('userPrefs', e)`.
- `Home({ modules, extra, todo })` ; bloc `{ id: 'todo', label: 'À faire', node: todo }`, premier de la liste.

**Rendu :** `section.card.todo` (`aria-label="À faire"`), titre « 📌 À faire ». Ligne automatique : lien ou
bouton pleine largeur, « › » (`quest` : `scrollIntoView` sur `.hblock[data-id="quest"]`). Truc : `CheckCircle`,
texte, « ✕ » (`aria-label="Supprimer {texte}"`). Formulaire : champ « Ajouter un truc… » (`maxLength` 200) et
« + ». Tant qu'une source charge, ses lignes et « Rien ne t'attend » sont absents.

- [ ] **Step 1:** Parcours Playwright (390 px, deux comptes) qui échoue : le bloc est en tête ; « Prévoir le
  repas » présent puis absent après saisie d'un repas du soir ; ajouter par « + » et par Entrée (un seul truc
  chacun), texte vide refusé, texte de 200 caractères sans espace sans débordement ; cocher, recharger : toujours
  coché ; horloge au lendemain : disparu ; supprimer ; l'autre compte ne voit rien ; en mode Modifier rien ne se
  coche ; au rechargement, « Rien ne t'attend » n'apparaît jamais avant les lignes.
- [ ] **Step 2:** L'exécuter → échec (pas de bloc).
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test && npm run build`, puis le parcours (390 et 1240 px, clair et sombre) → succès,
  aucune erreur console.
- [ ] **Step 5:** Commit « À faire : bloc d'accueil » et `git push -u origin claude/loving-hamilton-uc1e98`.
