# Carnet : étapes — plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Cases à cocher (`- [ ]`).

**Goal:** des étapes (lieu, date, note, photos) sur la carte d'un voyage, et plus aucune liste coupée au bord.

**Architecture:** une étape est un repère existant (`trip.pins`) avec un 4e élément facultatif `{ id, date, note }` ; une photo porte `place` (identifiant d'étape). Aucune nouvelle collection, règles Firestore inchangées.

**Tech Stack:** React, TypeScript, Leaflet, Firestore, Vitest.

**Spec:** docs/superpowers/specs/2026-12-29-carnet-etapes-design.md

## Global Constraints
- Code dans `src/modules/carnet/` (sauf tâche 1 : style partagé) ; SDK Firebase seulement via `src/lib/data/`.
- Couleurs, rayons, espacements : tokens CSS. Textes en français, dates en français (`DateField`).
- Aucune valeur `undefined` écrite dans Firestore.

## Review Focus
- Repères déjà enregistrés sans identifiant : ils restent affichés, modifiables, et gardent leurs photos.
- Étape retirée : ses photos restent dans la galerie, sans lieu.
- Voyage perso de l'autre : étapes lisibles, rien de modifiable.
- Image de repère : seule une image `data:` valide entre dans le HTML de la carte.
- 20 photos atteintes depuis une étape : message, rien de perdu.

---

### Task 1 : Rien de coupé au bord
**Files:** Modify `src/shared/styles/ui.css` (`.chips`), `src/modules/carnet/carnet.css` (`.frise`) ; Test `tests/unit/styles.test.ts`.
- [ ] Test : aucune feuille de `src/**/*.css` ne contient `overflow-x: auto|scroll`. Run `npx vitest run tests/unit/styles.test.ts`. Expected: FAIL (`ui.css`, `carnet.css`).
- [ ] `.chips` et `.frise` passent à la ligne (`flex-wrap: wrap`) ; le trait de la frise est porté par chaque élément, pour suivre les retours à la ligne. Expected: PASS.
- [ ] Vérifier au navigateur, à 390 et 1280 px, sur chaque écran : aucun élément plus large que sa boîte.
- [ ] Commit.

### Task 2 : Modèle des étapes
**Files:** Create `src/modules/carnet/steps.ts` ; Modify `types.ts`, `docs.ts`, `places.ts` (`toKml`) ; Test `tests/unit/steps.test.ts`.
**Interfaces (Produces):** `type Pin = [label: string, lon: number, lat: number, extra?: PlaceExtra]`, `PlaceExtra = { id?: string; date?: string; note?: string }` ;
`pinId(pin): string` (extra.id, sinon `lat,lon` à 5 décimales) ; `orderedPins(pins): Pin[]` (datées par date, puis les autres dans l'ordre de saisie) ;
`pinToDoc(pin): PinDoc` / `pinFromDoc(doc): Pin` ; `withExtra(pins, id, patch): Pin[]` (conserve l'identifiant, retire les champs vides) ;
`mapsUrl(pin): string` ; `markerImage(data?: string): string | undefined`.
- [ ] Tests : ordre ; identifiant conservé après `withExtra` ; aller-retour doc sans `undefined` ; repère ancien `{label,lon,lat}` ; `mapsUrl` = `https://www.google.com/maps/search/?api=1&query=48.8584,2.2945` ; `markerImage` refuse guillemets et `http:`. Expected: FAIL puis PASS.
- [ ] Commit.

### Task 3 : Étapes et photos dans la fiche
**Files:** Create `parts/PlaceSheet.tsx` ; Modify `store.ts`, `parts/Places.tsx`, `parts/TripMap.tsx`, `parts/Photos.tsx`, `screens/TripScreen.tsx`, `screens/OnsiteScreen.tsx`, `screens/StepScreen.tsx`, `carnet.css`, `README.md`, `docs/decisions.md`.
**Interfaces:** `useTripPhotos(trip).add(files, place?)`, `.setPlace(id, place | null)`, `Photo.place?: string | null` ; `TripMap` reçoit `line?: boolean` et `MapPin.image?: string`.
- [ ] Carte toujours visible dans la section Itinéraire, repères numérotés dans l'ordre des étapes, trait, vignette.
- [ ] Liste des étapes (numéro, nom, date, nombre de photos) ; toucher une étape ou son repère ouvre `PlaceSheet` : date, note, photos (ajouter, choisir parmi celles du voyage, détacher), « Ouvrir dans Google Maps », retirer l'étape ; lecture seule si `!canEdit`.
- [ ] Fiche d'une photo : choix « Lieu » (facultatif).
- [ ] Run `npm test && npm run build`. Expected: tout passe. Parcours navigateur à deux comptes. Commit.
