# Menu — design (à valider)

## But
Ne plus chercher quoi manger et moins gaspiller : prévoir la semaine, en tirer la liste de courses,
garder les recettes, recevoir des idées. Utilisé par les deux, surtout en cuisine et au magasin (téléphone).

## Approches
| Approche | Pour / contre | Choix |
|---|---|---|
| A. Sans IA | Gratuit, rien d'exposé / aucune recette nouvelle | Base de B |
| B. A + tâche Claude planifiée qui cherche des recettes | Idées neuves sans serveur ni clé payante / pas de réponse à la demande, liste publique | **Retenue** |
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

## Tâche planifiée
Même circuit que les offres du Carnet : la tâche cherche 5 à 10 recettes avec ingrédients et lien, une fois par
semaine, les dépose dans `recettes.json` sur la branche `claude/recettes` ; une action GitHub vérifie et écrit
dans la préprod. La tâche ne lit ni Firestore ni les notes : elle n'apprend pas. Les préférences de recherche
sont données dans la consigne de la tâche, sur claude.ai, et ne sont pas écrites dans le dépôt. La liste
déposée reste publique : on peut en déduire des préférences. Aucun nom ni donnée personnelle dedans.
Une idée non gardée disparaît après 3 semaines. Une recette déjà vue (même lien ou même nom) n'est pas reproposée.

Sécurité : même risque que pour les offres (qui peut écrire sur la branche peut modifier l'action et atteindre
la clé), étendu à une seconde branche.

## Données
Nouvelles collections communes au foyer : `menuRecipes`, `menuMeals` (`<date>_<midi|soir>`), `menuShopping`,
`menuIdeas`, `menuSettings`. À déclarer dans `src/lib/data/types.ts` et `firestore.rules`.

## Lots
1. Recettes, Semaine, Courses, carte d'accueil.
2. Idées : notes, filtre, classement, import, tâche planifiée (créée à ce moment, avec accord).

## Hors sujet pour l'instant
Restos, suivi du budget (pas de prix saisis), photos, import direct depuis Instagram (impossible depuis les
comptes ; on colle le lien), production.
