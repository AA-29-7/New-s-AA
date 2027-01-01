# Bobine de film — conception

Date : 2027-01-01. Statut : validée le 2027-01-01, sauf « Jeu », ajouté ensuite.

## Intention
Trouver quoi regarder quand on ne sait pas, seul ou à deux, le soir, sur téléphone
ou ordinateur. Aujourd'hui rien n'est suivi. Critère d'abandon : pas intuitif.
Source : questionnaire rempli par Antoine, complété en discussion.

## Périmètre (version 1 complète, au plus vite)
- Roue qui tire un film ou une série dans TMDb, filtrée par durée et genre.
- Limitée aux abonnements : Netflix, Disney+, Canal+, Apple TV+, HBO Max,
  Prime Video, en France. Location et achat ignorés.
- Titre déjà vu : la roue le signale et propose de la relancer. À deux, il suffit
  que l'un des deux l'ait vu ; seul, seule ma coche compte.
- Liste commune et listes perso. Les listes perso sont visibles par l'autre et
  modifiables seulement par leur propriétaire. Recherche d'un titre à ajouter.
- Coche « déjà vu ». Note, avis et date facultatifs, visibles par l'autre dès l'envoi.

Hors périmètre : import d'une liste IMDb (il n'y en a pas). Cette conception
remplace ce point de `docs/decisions.md`, à mettre à jour.

## Jeu (proposition, exigée par `CLAUDE.md`)
- Série : nombre de semaines d'affilée avec au moins un titre vu.
- Compteur et badges aux 1er, 10e, 25e et 50e titres vus, par personne.
- Tout est recalculé depuis les coches « vu » datées ; rien de plus n'est stocké.

## Approches
1. **Appel direct à TMDb depuis l'appli** (retenue) : gratuit, à jour, déjà prévu
   par les décisions. La roue demande le réseau.
2. Catalogue importé dans Firestore par un workflow : filtres libres, mais lourd,
   vite périmé, et il consomme le quota gratuit.
3. Fonction serveur : écartée, demande l'offre payante.

## Écrans (charte, gommette 🎬)
1. **Roue** : seul / à deux, film / série, durée, genre, bouton « Lancer la roue ».
2. **Résultat** : affiche, durée, plateformes, « Déjà vu, relancer », « Ajouter à
   une liste », « On le regarde ».
3. **Listes** : commune et perso, recherche.
4. **Fiche** : déjà vu, note, avis, date, notes des deux côte à côte.

Mention « Disponibilités : JustWatch » et crédit TMDb obligatoires.

## Technique
- Clé : `VITE_TMDB_API_KEY`, à transmettre à l'étape de construction de
  `.github/workflows/deploy-preprod.yml` (`vars` au niveau du dépôt, ou `secrets`).
  La clé est lisible dans le site publié : choix déjà acté dans les décisions.
- `films` : un titre par liste. Commune : `ownerId: null`. Perso : `ownerId` = uid.
  `visibility: household` dans les deux cas.
- `filmRatings` : un document par personne et par titre (vu, note, avis, date),
  `visibility: household`. Une coche « déjà vu » suffit à le créer.
- Les règles empêchent de changer `ownerId` : changer de liste = supprimer puis créer.
- États à prévoir : clé absente, hors connexion, aucun résultat, TMDb en erreur.

## Laissé à la réalisation
Forme de l'animation, paliers de durée, note sur 5 ou 10, identifiants des
documents et règle associée si nécessaire.

## À vérifier avec un appel réel
- Filtres plateforme, durée et genre combinés (retours de forum contradictoires).
- Durée des séries : probablement celle d'un épisode.
- Genres : listes distinctes pour films et séries.
- Présence des six plateformes dans la liste française de TMDb.
