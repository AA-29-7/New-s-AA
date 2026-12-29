# Menu — design (validé)

## But
Ne plus chercher quoi manger et moins gaspiller : prévoir la semaine, en tirer la liste de courses,
garder les recettes, recevoir des idées. Utilisé par les deux, surtout en cuisine et au magasin (téléphone).

## Approches
| Approche | Pour / contre | Choix |
|---|---|---|
| A. Sans IA | Gratuit, rien d'exposé / aucune recette nouvelle | Base de B |
| B. A + tâche Claude planifiée qui cherche des recettes, profil dans Drive | Idées neuves selon vos goûts, sans serveur ni clé payante / pas de réponse à la demande | **Retenue** |
| C. IA dans l'appli | Répond à la demande / serveur et clé payante | Écartée |

## Écrans (module `src/modules/menu/`)
- **Semaine** : sept jours, un déjeuner et un dîner par jour. Une case reçoit une recette ou un texte libre.
- **Courses** : ingrédients des recettes de la semaine, regroupés par nom (quantités affichées côte à côte,
  sans conversion), plus des articles ajoutés à la main. Cases à cocher, utilisables hors connexion.
  Changer la semaine conserve les coches et les ajouts à la main.
- **Recettes** : nom, ingrédients (une ligne chacun), étapes facultatives, lien (Instagram, site, vidéo).
  Ajout rapide : coller un lien et donner un nom ; les ingrédients se complètent plus tard. Une recette
  sans ingrédients est signalée dans Courses.
- **Idées** (dans Recettes) : propositions de la tâche. « Garder » l'ajoute aux recettes, « Non merci » la masque
  pour les deux.
- **Accueil** : repas du soir et nombre d'articles restant à acheter.

## Goûts
- Ingrédients à éviter : réglage commun dans l'appli ; les idées qui en contiennent sont masquées.
- « J'aime / j'aime pas » par recette. Les idées sont classées selon ces notes, ce qui a été cuisiné et les
  ingrédients déjà prévus dans la semaine (contre le gaspillage). Ce classement se fait sur le téléphone.

## Import depuis Instagram
Aucun accès officiel aux publications enregistrées : pas d'import automatique des comptes.
- **iPhone** : un raccourci « Ajouter à Menu » dans Partager ouvre `/menu/ajouter?lien=…` (dans Safari,
  une connexion à faire une fois). Mode d'emploi dans `docs/menu-instagram.md`.
- **Android** : l'appli installée apparaît dans Partager (`share_target`).
- **Partout** : coller le lien. Coller la légende dans « Légende » permet à la tâche d'en tirer les ingrédients.

## Tâche planifiée et profil (Google Drive)
Un dossier Drive « Menu (Le QG) », partagé avec le compte de service Firebase déjà en place, contient :
- « Profil Menu » : écrit à la main (budget, envies), jamais réécrit ;
- « Profil Menu (auto) » : réécrit par l'action (ingrédients à éviter, plats aimés, pas aimés, souvent cuisinés,
  légendes à mettre au propre) ;
- les fichiers `recettes-AAAA-MM-JJ.json` déposés par la tâche.

Une fois par semaine, la tâche lit le profil, cherche 5 à 10 recettes, dépose le fichier dans le dossier,
puis pousse un signal daté (`signal.txt`, sans autre contenu) sur la branche `claude/recettes`. Ce push lance
une action GitHub qui importe le dernier fichier dans la préprod et réécrit le profil. Rien de personnel ne
passe par GitHub ; l'action n'affiche que des nombres. Le profil a donc jusqu'à une semaine de retard.
Une idée non gardée disparaît après 3 semaines. Une recette déjà vue (même lien ou même nom) n'est pas reproposée.

Risques acceptés : la tâche lit des pages web, a accès à tout le Drive de son propriétaire (pas seulement au
dossier) et peut écrire dans le dépôt, donc atteindre la clé. La consigne le limite, sans barrière technique.

## Données
Nouvelles collections communes au foyer : `menuRecipes`, `menuMeals` (`<date>_<midi|soir>`), `menuShopping`,
`menuIdeas`, `menuSettings`. À déclarer dans `src/lib/data/types.ts` et `firestore.rules`.

## Lots
1. Recettes, Semaine, Courses, carte d'accueil.
2. Idées : notes, filtre, classement, import, tâche planifiée (créée à ce moment, avec accord).

## Hors sujet pour l'instant
Restos, suivi du budget (pas de prix saisis), photos, import automatique des comptes Instagram, production.
