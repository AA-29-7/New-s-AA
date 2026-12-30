# Déco du QG, lot 1 : couleurs et fond

Approuvé le 30 décembre 2026. Références : charte §3 et §11, maquette `Hub et Design System.dc.html` (10a, 10b).

## Pourquoi
La personnalisation est dessinée mais pas codée. Au questionnaire sur l'accueil, Alex et Antoine
demandent un accueil à leur goût.

## Ce qui est construit
- « Mon profil » → bouton **Déco du QG**.
- **Ma couleur** : 4 teintes assorties à celle de l'autre, « 🎲 Surprends-moi » (4 autres très
  différentes), rappel de la couleur de l'autre, aperçu avant de garder. Les teintes trop proches de
  celle de l'autre sont écartées.
- **Mon fond** : onglets Couleurs / Saisons / Fêtes (listes de la charte, dégradés de la maquette),
  option « Changer tout seul selon la saison et les fêtes ». Un fond de saison ou de fête ajoute deux
  émojis discrets dans un coin de l'accueil.
- La couleur d'une personne la représente partout, sur les deux téléphones. Le fond ne s'applique
  qu'à sa propre session.

## Hors de ce lot
Accueil modifiable (lot 2). Nouveaux blocs : météo, phrases d'Alex, vision board, cryptos à jour,
idées IA d'Antoine (lot 3).

## Approches
- **Retenue : réglages en ligne**, lisibles par les deux, modifiables par leur seul propriétaire.
- Écartée : réglages sur le téléphone. Plus simple, mais l'autre ne verrait pas la couleur choisie et
  un changement d'appareil la perdrait.
- `userPrefs` ne convient pas : ces documents sont privés par règle de sécurité.

## Contraintes et choix
- Nouvelle collection dans les règles Firestore ; les règles générales (propriétaire seul) suffisent.
  Elle est publiée avec la préprod à la fusion.
- En mode sombre, le fond reste celui du mode sombre ; la couleur choisie s'applique avec des teintes
  et encres adaptées.
- « Anniversaire » se choisit à la main (aucune date connue) ; il n'est pas dans le mode automatique.
- Les teintes d'Antoine, absentes de la maquette, sont composées autour du mauve.
- Aucune modification du code du module Habitudes : il suit la couleur par les variables CSS.
- Aucune couleur en dur dans les composants (les palettes sont des données, à un seul endroit).

- « Changer tout seul » est éteint par défaut : rien ne change sans un choix.
- Les teintes de la maquette trop claires pour du texte blanc sont un peu foncées (contraste 4,5:1).

## Laissé à la construction
Dates des saisons et fêtes, seuil « trop proche », valeurs exactes des teintes et encres dérivées.
