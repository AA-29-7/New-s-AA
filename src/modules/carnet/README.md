# Module Carnet de voyage

Préparer, vivre et garder en mémoire les voyages. Spécification :
`docs/design/carnet-de-voyage/README.md` ; prototype :
`docs/design/prototypes/Carnet de voyage.dc.html`.

- `index.tsx` : routes du module (`/carnet/*`), résumé pour l'accueil, navigation.
- `screens/` : Accueil, Nos voyages, Fiche voyage, Étape, Discover, Sur place. La préparation est une section de la
  fiche (`parts/Preparation.tsx`) ; `sections.ts` choisit la section, `paths.ts` les adresses.
- `parts/` : feuille « Nouvelle dépense », photos, carnet, carte (Leaflet + OpenStreetMap).
- `autoOffers.ts` : règles de l'import automatique des offres (pures, `tests/unit/autoOffers.test.ts`),
  utilisées par `scripts/import-offers.mjs` ; consigne de la tâche : `docs/discover-auto-consigne.md`.
- `logic.ts` : règles métier pures (qui doit quoi, budget, étapes, filtres), testées
  dans `tests/unit/carnet.test.ts`.
- `store.ts` : données Firestore (`trips`, `tripExpenses`, `tripNotes`, `tripPhotos`, `tripPreps`,
  `userPrefs` privé) via les hooks de `src/lib/data/` ; fournisseur unique `CarnetProvider`.
  `docs.ts` : types de documents et conversions pures (Firestore refuse les tableaux imbriqués).
  `imageResize.ts` : photos redimensionnées à 1280 px max en JPEG, < 1 Mo, stockées dans `tripPhotos`.
- `sheet.ts` / `sheetFile.ts` : « Importer mon Excel » (.xlsx ou son PDF), testés dans `tests/unit/sheet.test.ts`
  avec des données inventées ; `demoCleanup.ts` repère les anciens voyages fictifs à effacer.
- `keepsake.ts` (contenu et déroulé, testé) / `keepsakeDraw.ts` (dessin) : vidéo et affiche d'un voyage terminé.
- `data/demo.ts` : catégories et valeurs par défaut ; les voyages fictifs ne servent plus qu'au nettoyage et aux tests.

À faire : génération IA dans l'app,
partage en lecture, convertisseur.

## Étapes

Chaque lieu de la carte est une étape (`steps.ts`) : date, note et photos facultatives.
