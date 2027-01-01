# Module Bobine de film

Trouver quoi regarder, seul ou à deux. Conception : `docs/superpowers/specs/2027-01-01-bobine-design.md`.

## Écrans
- `/bobine` : la roue tire un film ou une série dans TMDb (durée, genre, abonnements).
- `/bobine/listes` : jeu, « À noter », liste commune et listes perso, recherche.
- `/bobine/titre/:kind/:id` : fiche (« déjà vu », date, note, avis ; celle de l'autre en lecture seule).
- Accueil : carte « Lancer la roue », « N à voir » (liste commune et la mienne, non vus).

## Données
- `films` : un titre par liste (commune : `ownerId: null`). `filmRatings` : une fiche par personne et par titre.
- Clé TMDb : `VITE_TMDB_API_KEY` au moment du build, jamais commitée.
- Crédits obligatoires : « Disponibilités : JustWatch » et la mention TMDb.

## Jeu
Calculé depuis les coches « vu », par personne ; rien n'est stocké.
- Titres vus : toutes les coches, avec ou sans date.
- Série : semaines d'affilée (lundi → dimanche) avec au moins un titre vu **daté** ; la semaine en cours peut rester vide.
- Badges au 1er, 10e, 25e et 50e titre vu.

## Fiches illisibles
Si la lecture de `filmRatings` échoue (`ratingsError`), la saisie des fiches est bloquée : une fiche paraîtrait vide
et serait écrasée.
