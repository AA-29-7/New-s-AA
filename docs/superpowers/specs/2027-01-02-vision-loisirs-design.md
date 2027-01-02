# Vision 2027, partie 2 : loisirs créatifs

Approuvé le 2 janvier 2027. Suite de `2027-01-01-vision-design.md` : module toujours privé, visible
d'une seule personne.

## Ce qu'on voit

Sur la page Vision, sous les objectifs, « Mes loisirs créatifs » :

- des **dossiers de couleur** (emoji, nom, nombre de créations faites) ; on en crée, renomme, retire ;
- sans dossier, des noms proposés à toucher (génériques), ou un nom libre ;
- **L'idée du mois** : un loisir tiré d'une liste générique, différent d'un mois à l'autre, jamais un
  dossier déjà là. « Ajouter » crée le dossier ; « Passer » la cache jusqu'au mois suivant.

Un dossier a sa page (`/vision/loisirs/<id>`) : **J'ai fait** et **À tenter**. On ajoute une idée par
son titre ; la cocher la passe dans « J'ai fait » avec la date du jour, la décocher la renvoie.
En la touchant : titre, date, commentaire, note de 1 à 5 cœurs, une photo, suppression.

## Gamification

Chaque création faite dont la date est au 1er janvier 2027 ou après rapporte **20 points** au
personnage ; la décocher ou la supprimer les retire. Un mot doux accompagne la coche.

## Règles

- Retirer un dossier supprime ses idées, ses créations et leurs photos : confirmation, et connexion
  exigée (pas de photos orphelines).
- Photo : mêmes réduction et messages que les objectifs ; ajout seulement avec connexion.
- Dossiers et créations vivent dans `vision`, photos dans `visionPhotos` : mêmes règles privées,
  toujours hors de « Télécharger mes données ».

## Approches

- **Mêmes collections privées, préfixes d'identifiants distincts** (choisi) : aucune règle nouvelle.
- Nouvelles collections : plus net, mais règles, export et déploiement à refaire sans bénéfice.
- Module séparé « Loisirs » : un menu de plus ; la demande était « dedans » la vision.

## Hors périmètre

Import texte des créations, partage avec l'autre, point finance, missions du jour.
