## 2026-09-27 — Backend : Firebase, offre Spark
- Décision : Firebase (Authentication + Firestore), offre gratuite Spark.
- Écarté : alternative Postgres envisagée (500 Mo–1 Go contre 1 Go Firestore) ;
  autres backends gratuits avec mise en pause pour inactivité.
- Raison : espace disponible, pas de keep-alive à maintenir.

## 2026-09-27 — Pas de Cloud Storage : photos dans Firestore
- Décision : pas de Cloud Storage for Firebase. Photos redimensionnées côté
  client (1280 px max, JPEG) et stockées directement dans les documents
  Firestore de la collection tripPhotos (< 1 Mo par photo).
- Écarté : Cloud Storage sur offre Blaze (carte bancaire obligatoire depuis
  le 03/02/2026, dépenses non plafonnées) ; hébergeurs d'images tiers.
- Raison : Cloud Storage n'est plus accessible sur l'offre gratuite Spark
  depuis février 2026. Volume faible attendu (< 20 photos par voyage).
- Conséquences : capacité estimée à ~3000 photos sur le 1 Go Firestore
  (à vérifier en usage réel). Les photos sont incluses dans l'export JSON.

## 2026-09-27 — Front et hébergement
- Décision : React + Vite + TypeScript. PWA (app installable) via
  vite-plugin-pwa. Hébergement sur Firebase Hosting (adresse *.web.app).
- Écarté : Next.js (fonctions serveur inutiles ici) ; GitHub Pages
  (contournements nécessaires pour le routage et le domaine d'authentification).
- Conséquences : pas de nom de domaine personnalisé pour l'instant (budget 0).

## 2026-09-27 — Clé API TMDb
- Décision : clé TMDb dans le code front, injectée via variable d'environnement
  au moment du build (.env.local, jamais commitée).
- Écarté : passage par une Cloud Function (exige l'offre payante Blaze).
- Raison : clé en lecture seule sur des données publiques de films, usage privé.

## 2026-09-27 — Structure des données Firestore
- Décision : une collection par module (habits, habitLogs, journalEntries,
  trips, tripPhotos, films, filmRatings). Chaque document porte :
  - hid : identifiant de l'espace couple
  - ownerId : uid du propriétaire, ou null si commun
  - visibility : 'private' ou 'household'
  Collection households/{hid} avec members: { uid: 'member' | 'viewer' }.
- Écarté : sous-collections par utilisateur (rendent coûteux le partage et
  la visibilité croisée entre les deux personnes).
- Conséquences : les requêtes filtrent toujours par hid + visibility (les
  règles de sécurité ne filtrent pas les listes, seulement les accès directs).
  Le rôle 'viewer' est prévu dans le schéma dès maintenant mais n'est pas
  encore activé dans les règles (accès en lecture à des tiers, à activer plus tard).
  Firestore configuré avec le cache persistant pour fonctionner hors connexion.

## 2026-09-27 — Journal : strictement privé
- Décision : les entrées du Journal ne sont jamais partagées entre les deux
  personnes, y compris a posteriori. Un journalEntry est toujours
  ownerId = auteur, visibility = 'private'.

## 2026-09-27 — Ordre de construction et méthode de travail
- Décision : Phase 0 (préparation, ce prompt) → Phase 1 (socle, en 2 branches
  parallèles : "data-layer" pour Firebase/auth/lib-data/export JSON,
  "ui-shell" pour le style commun/navigation/PWA) → Phase 2 : Carnet de
  voyage ET Habitudes en parallèle (un module par personne) → Phase 3 :
  Journal ET Bobine en parallèle.
- Deux projets Firebase distincts : un projet "dev" pour les tests, un projet
  "prod" pour les données réelles.
- Règles de travail à 2 branches : jamais de commit direct sur main ;
  récupérer main en début de session ; fusionner les branches ensemble en
  fin de session ; déploiement en production uniquement depuis main, par
  une seule personne à la fois.
- Reprise de données : import unique d'un fichier Excel existant pour le
  Carnet de voyage (sera fourni). Pour la Bobine, reprise des seuls
  identifiants IMDb d'une liste existante, enrichis ensuite via l'API TMDb
  (endpoint /find). Journal et Habitudes repartent de zéro.

## 2026-09-28 — Automatisation de session en lecture seule
- Décision : hook SessionStart en lecture seule + CLAUDE.md + skills
  /demarrer-session et /finir-session. Fusion via pull request sur GitHub.
- Écarté : création automatique de branche, fusion et déploiement
  automatiques.
- Raison : deux personnes travaillent en parallèle, une erreur
  automatique toucherait main ou les données de production.
- Conséquences : la branche est créée après confirmation, la fin de
  session est déclenchée à la main.

## 2026-09-28 — Fusion à deux étages avec revue de code obligatoire
- Décision : workflow de fusion à deux étages, branche perso → préprod
  (branche unifiée de test) → main (prod). Revue de code complète via
  /code-review, intégrée au skill /finir-session, avant toute fusion vers
  préprod et avant toute fusion préprod → main.
- Écarté : fusion directe branche perso → main ; skill de revue dédié au
  projet plutôt que réutilisation de /code-review.
- Raison : détecter les régressions et effets de bord avant qu'ils
  n'atteignent la production, sans dupliquer un outil de revue déjà
  disponible.
- Conséquences : la branche préprod reste à créer (hors de ce lot) avant
  que /finir-session puisse comparer les diffs dessus. La revue reste un
  rapport informatif : elle n'exécute ni ne bloque aucune fusion, la
  décision humaine finale se prend en pull request.

## 2026-10-12 — Icône PWA provisoire, à remplacer
- Décision : icône provisoire (`public/icon.svg`, « AA » sur fond vert) pour
  ne pas bloquer le développement des modules.
- Conséquences : à faire plus tard — remplacer par la vraie icône et ajouter
  les versions PNG 192×192 et 512×512 dans le manifeste (`vite.config.ts`),
  car iOS gère mal le SVG pour l'écran d'accueil.

## 2026-10-26 — L'application s'appelle « Le QG »
- Décision : le nom de l'application devient « Le QG » (anciennement « New AA's »).
- Conséquences : documentation mise à jour (CLAUDE.md, README, skills de
  session). Les anciennes entrées de ce journal gardent l'ancien nom, par
  fidélité à l'historique. Le nom affiché dans l'interface (AuthGate, AppShell,
  index.html, manifeste PWA dans vite.config.ts), le nom du paquet npm, le
  dépôt GitHub et les noms de projets Firebase restent à renommer si voulu.

## 2026-11-13 — Design du QG : charte, thèmes clair et sombre
- Décision : la charte `docs/design/CHARTE_GRAPHIQUE.md` est la source de vérité
  du style. Tokens CSS dans `src/shared/styles/tokens.css`, composants communs
  dans `src/shared/ui/`. Deux thèmes disponibles partout : clair (cachemire) et
  sombre (« cacao nuit », valeurs proposées par le prototype du Carnet), au
  choix par appareil (clair / sombre / automatique).
- Écarté : thème sombre limité au Carnet de voyage (la charte demande qu'il
  s'applique à toute l'app s'il existe).
- Conséquences : aucune couleur, aucun rayon ni espacement en dur dans les
  composants. Police Manrope hébergée en local (paquet
  `@fontsource-variable/manrope`), aucun CDN.

## 2026-11-13 — Première livraison des écrans : données de démonstration, gardées sur l'appareil
- Décision : l'accueil, la quête du QG, le Carnet de voyage et les Habitudes
  sont livrés avec les données fictives des maquettes ; les actions (coches,
  dépenses, notes) sont gardées sur l'appareil (`src/shared/lib/localStore.ts`,
  localStorage ; photos en IndexedDB) et partagées par les deux profils de cet
  appareil.
- Écarté : branchement Firestore immédiat (nouvelles collections et règles de
  sécurité à concevoir, non testable sans accès au projet Firebase).
- Conséquences : rien n'est encore synchronisé entre les deux téléphones.
  Le branchement sur `src/lib/data/` (Firestore) est l'étape suivante, module
  par module. Les règles métier sont des fonctions pures testées
  (`npm run test:unit`), réutilisables telles quelles.

## 2026-11-13 — Profil choisi sur l'appareil
- Décision : au premier lancement, chacun choisit son profil (Alex ou Antoine).
  Le choix est mémorisé par compte sur l'appareil et fixe `data-user`
  (couleurs `--user-*` / `--other-*`). Il se change depuis le profil.
- Conséquences : à remplacer par une correspondance uid → personne portée par
  le foyer (`households/{hid}`) quand les données seront synchronisées.

## 2026-11-13 — Branches de design basées sur data-layer
- Décision : les branches `qg/design`, `carnet/design` et `habitudes/design`
  sont empilées à partir de `data-layer` (preprod + configuration Hosting),
  puis fusionnées dans `preprod` par pull request.
- Raison : `main` ne contient que le commit initial ; la configuration Hosting
  nécessaire au déploiement de la préprod n'était que sur `data-layer`.

## 2026-11-13 — Carnet de voyage : cartes Leaflet + OpenStreetMap
- Décision : cartes embarquées avec Leaflet (paquet npm, chargé à la demande)
  et les tuiles OpenStreetMap, comme dans le prototype. Routes du module sous
  `/carnet/*` (convention du registre) plutôt que `/voyage/*`.
- Conséquences : les tuiles demandent le réseau ; hors connexion la carte
  reste grise mais les repères et le reste de l'écran s'affichent. Génération
  IA dans l'app, partage en lecture et convertisseur restent « Available
  soon… » ; « Importer depuis Claude » fonctionne par copier-coller.

## 2026-11-13 — Branchement des données sur Firestore : modèle et règles
- Décision : toutes les données des écrans passent par `src/lib/data/` (hooks
  `useCollection` / `useRepo`). Collections ajoutées : `habitCategories`,
  `habitGoals`, `quests`, `tripExpenses`, `tripNotes`, `tripPreps`, `userPrefs`.
  Les coches sont un document par (habitude, personne), modifié par
  `arrayUnion` / `arrayRemove` ; les dépenses et pages du carnet sont un
  document chacune (pas de tableau partagé écrit par les deux).
- Décision : l'identité Alex / Antoine vient de `households/<id>.people`
  (uid → personne), saisi dans la console comme `members`. L'écran « Qui es-tu ? »
  est supprimé.
- Décision : règles resserrées — un document à propriétaire n'est modifiable ou
  supprimable que par lui ; un document commun (`ownerId: null`) par les deux
  membres. « Chez Antoine, lecture seule » est donc garanti par les règles et plus
  seulement par l'interface. `userPrefs` est toujours privé.
- Écarté : tableaux partagés écrits par les deux personnes (conflits hors
  connexion) ; choix du profil sur l'appareil (usurpation possible).
- Conséquences : les règles et `people` doivent être déployés / renseignés sur
  Firebase avant d'ouvrir la préprod (sinon « Profil non configuré »).

## 2026-11-13 — Données du Carnet sur Firestore : photos, carnet, préparations
- Décision : photos dans `tripPhotos` (JPEG 1280 px, boucle de qualité pour rester
  sous ~900 000 caractères), chargées voyage par voyage ; une page du carnet = un
  document (`tripNotes`), le format du carnet un document `<voyage>_mode` ; une
  préparation = un document `tripPreps` dont les étapes sont une table
  (`steps.<id>`), pour que deux personnes modifiant deux étapes ne s'écrasent pas.
  Préférences personnelles (offres enregistrées / écartées, accueil, filtres) :
  `userPrefs/carnet_<uid>`, toujours privé.
- Décision : les saisies de texte sont envoyées après 700 ms sans frappe ou à la
  perte du focus (hook `useDraft`), pas à chaque touche.
- Écarté : tableaux de tableaux dans les documents (refusés par Firestore :
  repères et propositions sont stockés comme objets) ; une écriture par frappe.
- Conséquences : `ignoreUndefinedProperties` activé. Un voyage sans dépenses
  saisies garde l'affichage généré d'après son total ; la première dépense le
  rend réel. Les voyages personnels de l'autre sont visibles mais en lecture seule.
- Démo : `VITE_SEED_DEMO=true` (préprod seulement) ; chaque personne sème ses propres
  documents, la première arrivée sème aussi les communs ; un semis ne se fait que si
  le serveur est vide (lecture serveur, jamais le cache).

## 2026-11-13 — Déploiement automatique de la préprod (GitHub Actions)
- Décision : `.github/workflows/deploy-preprod.yml` construit et déploie le site et
  les règles Firestore sur le projet de préprod à chaque fusion dans `preprod`
  (ou à la main depuis l'onglet Actions). Aucun terminal ni installation locale.
- Décision : la clé du compte de service est un secret GitHub
  (`FIREBASE_SERVICE_ACCOUNT`), la configuration Firebase du site des variables
  GitHub ; rien n'est commité. Le build de préprod active `VITE_SEED_DEMO`.
- Écarté : déployer la production de la même façon (reste manuel, depuis `main`,
  une personne à la fois) ; jeton `firebase login:ci` (déprécié).
- Conséquences : une fusion dans `preprod` met à jour la préprod en ligne ; les
  règles Firestore sont déployées avec le site.

## 2026-12-28 — Carnet : un vrai cycle de vie des voyages, sans démonstration
- Décision : un voyage = un document `trips` et un document `tripPreps` de même identifiant,
  créés ensemble. Sans dates c'est une idée ; `state` = `annule` / `archive` met de côté sans
  supprimer. « Sur place » s'ouvre depuis le voyage : 4 onglets, sans bouton central.
- Décision : le Carnet ne sème plus de données de démonstration. Les offres de Discover
  restent des exemples, signalés comme tels, jusqu'au lot suivant.
- Écarté : créer un voyage au nom de l'autre (les règles l'interdisent) : « Commun » ou « Perso ».
- Conséquences : « Commun / Perso » ne change pas après la création (dupliquer). Un voyage
  perso de l'autre ne se gère pas. Un déploiement sans configuration Firebase échoue.
- Décision : la préprod porte les vraies données, `VITE_SEED_DEMO` passe à `false`
  (aucun module n'y sème de démonstration, Habitudes compris). Remplace la démo
  prévue le 2026-11-13.

## 2026-12-28 — Carnet, lots 2 à 4

- **Discover** : plus d'offres fictives. Les offres viennent d'une réponse de Claude collée (collection commune
  `tripOffers`), avec des liens de recherche pré-remplis. Aucun service payant.
- **Dépenses** : `amount` reste en euros ; `share` = part d'Alex (0,5 si absente) ; `orig` garde le montant en
  devise. Un taux par voyage. `settledDiff` = ce qui a déjà été remboursé, seul l'écart reste dû.
- **Services externes appelés depuis l'appli** : frankfurter.app (taux du jour, sur demande) et Nominatim
  d'OpenStreetMap (nom d'un lieu saisi). Seuls le code de la devise ou le nom du lieu sont envoyés.
- **Alerte de budget** : seulement après un budget choisi.
- **Non fait** : partage en lecture avec la famille (accès public aux données), notifications (voir `notifications.md`).

## 2026-12-28 — Discover alimenté par une tâche planifiée

- Une tâche Claude cherche des offres tous les 3 jours et pousse `offres.json` sur `claude/offres` ; une action
  GitHub les importe dans la préprod, sans validation humaine. Consigne : `discover-auto-consigne.md`.
- Offre automatique retirée après 9 jours, sauf si enregistrée ♥ ; si écartée, masquée pour les deux et la destination
  ne revient pas. Prix sans lien : retiré. 10 ajouts au plus par passe.
- La copie du workflow sur `claude/offres` ne suit pas les corrections faites sur `preprod` : la réaligner.
- **Reporté à plus tard** : protéger la clé (environnement GitHub, règle sur `preprod`, import parti de `preprod`).
  Choix : ne pas déplacer la clé et ne pas exiger d'approbation sur `preprod`.
- « Nouvelle recherche » ouvre la page des tâches planifiées. Écarté : déclenchement depuis l'appli (clé exposée
  ou serveur payant), écriture directe dans Firestore par la tâche (clé donnant accès à tout, Journal compris).
- Le dépôt est public : les offres déposées sont visibles.
- **Risque accepté** : la tâche lit des pages web et peut écrire dans le dépôt ; détournée, elle pourrait modifier un
  workflow et atteindre la clé. La consigne le limite, sans barrière technique.

## 2026-12-29 — Carnet : « Importer mon Excel »

- Le classeur « Récap des budgets des voyages » (.xlsx, ou son PDF) se lit sur le téléphone, depuis « Nos voyages ».
  Écarté : ranger les données dans le dépôt (public) ou les pousser par une action GitHub.
- Une dépense par ligne du classeur (identifiant fixe) : réimporter met à jour sans doublon. Les dépenses saisies
  dans l'appli restent ; « payé par » et la répartition corrigés à la main sont conservés.
- L'année n'est pas dans le classeur : déduite de l'ordre des voyages (du plus ancien au plus récent), modifiable.
- Payé par : compte commun, sauf les lignes « … a avancé », laissées à rembourser.
- Quand le total écrit dans une feuille diffère de la somme des lignes, les lignes font foi et l’écart est affiché.
- Les voyages de démonstration restés en base s'effacent depuis le même écran. Plus de ventilation inventée d'après
  un total, ni de jauge sans budget choisi.
- Nouvelle dépendance : `pdfjs-dist` (chargée seulement pour lire un PDF).

## 2026-12-29 — Carnet : préparer dans le voyage

- Décision : la préparation est une section de la fiche voyage (Préparation · Dépenses · Itinéraire · Souvenirs),
  ouverte par défaut avant le départ. Créer un voyage ouvre sa fiche. L'onglet « Préparer » disparaît (remplace la
  maquette) ; les anciennes adresses redirigent.
- Pas de section « Préparation » pour un voyage terminé, archivé, annulé ou perso de l'autre.
- Écarté : garder l'onglet en plus (deux chemins pour la même chose).

## 2026-12-29 — Carnet : étapes et photos par lieu
- Décision : un repère de la carte devient une étape (date, note, photos). Le détail est un 4e élément
  facultatif de `trip.pins` ; la photo porte `place`. Pas de nouvelle collection ni de règle.
- Écarté : suivi GPS (impossible en arrière-plan dans une appli web), placement automatique des photos,
  carte Google (compte de facturation requis).
- Décision : aucune liste ne défile à l'horizontale (frise et puces passent à la ligne).
- Limite : comme les repères avant, les étapes sont un tableau du voyage ; deux modifications faites en
  même temps hors connexion gardent la dernière envoyée.

## 2026-12-29 — Menu : recettes, semaine, courses, idées
- Idées par une tâche planifiée Claude ; profil de goûts et fichiers de recettes dans un dossier Drive, partagé
  avec le compte de service déjà utilisé. Dans le dépôt : un signal daté sur `claude/recettes`, rien de personnel.
- Écarté : sans idées (rien de neuf), IA dans l'appli (serveur et clé payante), dépôt privé à part (deux
  réglages de plus).
- Instagram : raccourci iPhone ou partage Android qui ouvre l'ajout ; pas d'accès aux enregistrements.
- **Risques acceptés** : la tâche a accès à tout le Drive de son propriétaire et peut écrire dans le dépôt.

## 2026-12-29 — Carnet : émoji de la frise selon la destination
- Décision : dans la frise, l'émoji est déduit à l'affichage (symbole de la ville, sinon drapeau du pays,
  sinon l'émoji du voyage). Rien n'est réécrit en base ; les autres écrans sont inchangés.

## 2026-12-27 — Habitudes, gamification
Séries avec joker (2/mois/habitude), points, équipe sur le commun, duel en % sur
le perso. Commune réussie si les deux cochent ; rattrapage la veille. Scores
calculés côté client (écarté : compteurs via Cloud Functions, offre payante).
Conséquence : changer un barème recalcule le passé. Ensuite : badges,
récompenses, univers (carte, animal, village).

## 2026-12-29 — Habitudes : le module évolue, les objectifs restent des compteurs
- Décision : quatre types (tous les jours, par semaine, quantité, objectif) ; une
  coche = un document `habitChecks`. Les objectifs gardent un compteur (10 points
  par quart de la cible, chacun le sien pour un commun). Jours souhaités facultatifs,
  sans effet sur le calcul. Bouton « Rappel » gardé, marqué « bientôt ».
- Écarté : objectifs par étapes ; remplacement complet du module.
- Conséquences : les habitudes et coches de l'ancien modèle ne s'affichent plus
  (documents conservés, `habitLogs` et `habitGoals` toujours exportés). La limite
  « veille » est appliquée par l'application, pas par les règles (coches hors
  connexion envoyées tard). Les règles interdisent de supprimer une habitude.

## 2026-12-29 — Journal, lot 1
- Décision : page du jour (humeurs, fierté, journée, question), calendrier et série avec un joker par semaine.
- Pas de chiffrement : la personne qui gère la base peut techniquement lire. Écarté : phrase secrète
  (un oubli ferait tout perdre).
- Humeurs ajoutées rangées dans `journalEntries` : privées sans nouvelle collection ni règle.
- Plus tard : vide ton sac, gratitudes, code, rappel, statistiques détaillées, photos, recherche, export en livre.
- Les textes s'ouvrent à l'écriture une fois la page confirmée par le serveur (hors connexion : tout de suite).
  Limite acceptée : le même champ modifié sur deux appareils dont un hors connexion garde le dernier envoi.
- À minuit, la page ne change pas tant qu'un champ a le curseur.
- Le Journal est retiré de la sauvegarde « Télécharger mes données » : ce fichier peut être transmis. Il n'a donc
  pas encore de copie à part.

## 2026-12-29 — Quête du QG : carte masquée après le 7
- Décision : sans défi lancé, la carte disparaît après le 7 du mois, sur l’accueil et dans
  Habitudes, et revient le 1er du mois suivant. Un défi proposé reste affiché, même refusé.
- Écarté : garder l’invitation tout le mois.

## 2026-12-30 — Bingo de janvier
- Décision : une grille 3 × 3 commune, remplie à deux dans l'appli ; chacun coche ses cases ;
  la première ligne gagne. Visible dans « Scores » en décembre (préparation) et en janvier 2027.
- Écarté : une grille par personne (moins comparable) ; des points d'équipe (c'est un duel).
- Conséquences : nouvelle collection `habitBingos` (règles et export). Une case déjà cochée
  ne change plus de défi (règle appliquée par l'application seulement).

## 2026-12-30 — Bingo mensuel et sous-objectifs
- Décision : une grille de bingo par mois à partir de janvier 2027, qui reprend les défis du
  précédent ; la suivante se prépare les 5 derniers jours.
- Décision : un objectif a des sous-objectifs : étapes à faire une fois (sans points) ou habitudes
  programmées. Chaque habitude liée a son réglage « fait avancer l'objectif » (+ combien par coche).
- Écarté : avancement automatique imposé, ou jamais.
- Conséquences : le compteur est recalculé depuis les coches ; changer le réglage recalcule le passé.

## 2026-12-30 — Récap du mois et de l'année
- Décision : cartes plein écran (moi, l'autre, nous deux), recalculées à l'ouverture ; rien n'est stocké.
  Carte sur l'accueil des 3 derniers jours du mois au 7 suivant ; celle de l'année du 29 décembre au 7 janvier.
- Journal exclu : ni textes, ni humeurs, ni série.
- Écarté : récap figé en base (déclencheur nécessaire) ; fabriqué à la main depuis l'export.
- Conséquences : corriger une donnée ancienne change le récap de ce mois.

## 2026-12-31 — Récaps : de l'accueil au profil
- Décision : vu jusqu'au bout, un récap quitte l'accueil ; « Nos récaps » est dans le profil, sous les quêtes.
- Écarté : synchroniser le « vu » entre appareils ; retirer la carte dès l'ouverture.

## 2026-12-30 — Carnet : souvenir préféré à deux, note du jour
- Décision : sur un voyage commun, chacun écrit son souvenir préféré ; les deux se révèlent quand les deux ont répondu
  (gamification). Demandé à partir du départ. Masquage fait par l'appli seulement.
- Décision : dans un carnet libre, la note prise sur place a sa propre page « Jour n ».
- « Régénérer » n'est affiché que s'il y a une autre proposition ; sinon « Importer depuis Claude ».

## 2026-12-30 — Carnet : vidéo et affiche du voyage
- Décision : les deux sont dessinées sur un canvas, sur le téléphone (vidéo verticale enregistrée par le navigateur, MP4
  sinon WebM ; affiche A4 en PNG), dans un style carnet collé inspiré d'un document fourni, aux couleurs de la charte.
- Décision : débloquées au retour, une fois les souvenirs écrits (les deux sur un voyage commun) et une photo ajoutée.
- Écarté : récap plein écran sans fichier ; service vidéo en ligne (coût, photos envoyées à un tiers).
- Limites : pas de musique ; l'écran doit rester allumé pendant la création (la durée de la vidéo).

## 2027-01-01 — Accueil : cours crypto en direct
- Décision : BTC, ETH et SOL en euros viennent de CoinGecko (sans clé), demandés par le téléphone à l'ouverture puis
  toutes les 5 minutes tant que l'appli est affichée. La dernière valeur reste sur l'appareil, avec son heure.
- Sans aucune valeur reçue, la ligne le dit ; aucun chiffre de maquette n'est affiché.
- Gamification : aucune, la ligne est une information.

## 2027-01-01 — Bobine : sans import IMDb, TMDb filtré par abonnements, jeu
- Décision : pas d'import d'une liste IMDb (il n'y en a pas). Remplace la reprise des identifiants IMDb prévue le
  2026-09-27 : les listes partent de zéro et se remplissent par la recherche ou la roue.
- Décision : la roue interroge TMDb directement depuis l'appli, en France, sur les seuls abonnements (Netflix, Disney+,
  Canal+, Apple TV+, HBO Max, Prime Video ; `flatrate`, location et achat ignorés). Crédits JustWatch et TMDb affichés.
- Décision (jeu), par personne : titres vus (avec ou sans date) ; badges au 1er, 10e, 25e et 50e ; série = semaines
  d'affilée (lundi → dimanche) avec au moins un titre vu daté, la semaine en cours pouvant rester vide. Tout est
  recalculé depuis les coches « vu ».
- « Déjà vu, relancer » n'enregistre pas de date : compté dans les titres vus, pas dans la série.
- Écarté : catalogue importé dans Firestore (lourd, vite périmé) ; fonction serveur (offre payante) ; points stockés.
- Conséquences : la roue demande le réseau ; changer le barème recalcule le passé.

## 2027-01-02 — Verre à remplir et emoji au choix
- Décision : les quantités de boisson (L, cl, ml, verres) ont un verre qui se remplit à chaque
  toucher (25 cl par défaut, réglable par habitude) ; tous les emojis du clavier sont acceptés.
- Gamification : le remplissage montre la progression, un « bravo » au verre plein.
- Écarté : un verre pour toutes les quantités (sans sens pour des pages ou des minutes).
