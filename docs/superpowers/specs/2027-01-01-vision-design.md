# Vision 2027, partie 1 : la vision et ses objectifs

Approuvé le 1er janvier 2027, sur maquettes et après un questionnaire rempli par Alex.

## Pourquoi

Suivre ses objectifs de l'année sans se décourager. Ce qui fait décrocher : des étapes trop grosses,
trop de choses à saisir, la culpabilité du retard.

## Ce qu'elle fait

- Module `vision`, visible d'Alex seulement ; toutes ses données sont privées.
- De haut en bas : les mots ; le personnage en petit (niveau, points) ; les objectifs « en cours »
  (3 au plus) ; les objectifs « en réserve » (liste repliée) ; « + Nouvel objectif ».
- Un objectif : nom, domaine, date en texte libre, 2 photos, étapes à cocher, récompense, barre.
  Les 4 prochaines étapes sont montrées, le reste se déplie. Tout cocher ouvre « C'est dans la boîte ».
- Lien facultatif, en lecture seule, vers un objectif d'Habitudes ou un voyage du Carnet. Lié, la barre
  vient de la source (compteur ou étapes d'Habitudes ; étapes de préparation « ok » du voyage), avec les
  habitudes rattachées ou le compte à rebours. Toucher le lien ouvre le module. Les étapes propres sont
  masquées, pas effacées.
- Jamais d'alerte de retard. Sans avancée depuis 14 jours, un mot doux propose d'ajouter une plus petite
  étape. Un mot doux aussi après une case cochée.
- Points, recalculés (jamais stockés) : 20 par étape ou étape de voyage, 5 par habitude rattachée cochée
  depuis le 1er janvier 2027, 100 par objectif terminé. Niveaux à 0, 200, 500, 900, 1400.
- Le personnage change à chaque niveau : veste, accessoires et décor.
- « Importer » : coller un texte qui crée mots, objectifs et étapes d'un coup (le contenu n'est ainsi
  jamais écrit dans le dépôt, qui est public). Le dessin du personnage, lui, est dans le code.
- Accueil : une carte « Vision » comme les autres modules (déplaçable, retirable).

Précisions après relecture : une source archivée (Habitudes, Carnet) garde son avancement et ses
points ; supprimée ou annulée, l'objectif revient à ses étapes. Un objectif terminé peut être rouvert.
Import et ajout de photo demandent une connexion. La Vision n'est pas dans « Télécharger mes données ».

## Données

Deux collections privées, même règle que `userPrefs` : `vision` (`<uid>_words`, `<uid>_o_<id>`) et
`visionPhotos` (`<uid>_p_<objectif>_<0|1>`, champ `objectiveId`, image réduite comme au Carnet). Une
collection à part pour les photos évite de les télécharger avec les réglages.

## Hors périmètre

Loisirs créatifs et idée du mois (partie 2), point finance, missions du jour, cochage d'Habitudes depuis
la vision. Aucun fichier des modules `habitudes` et `carnet` n'est modifié.

## Approches écartées

Tableau seul (ne suit pas l'avancement) ; reprise complète de l'ancien jeu (missions en double avec
« À faire ») ; recopier les objectifs d'Habitudes (double saisie).
