# Déco du QG, lot 2 : accueil modifiable

Approuvé le 31 décembre 2026. Références : charte §9 « Accueil », maquette `Hub et Design System.dc.html` (10c, 10d).

## Pourquoi
Au questionnaire, Alex et Antoine veulent tous les deux déplacer et retirer les blocs eux-mêmes.

## Ce qui est construit
- « ✎ Modifier » en haut de l'accueil, puis « Terminé ».
- Blocs déplaçables et retirables (sauf la quête) : récaps, quête, Aujourd'hui, Carnet, Journal, Menu, Bobine, fun fact.
  La salutation et la ligne d'info restent fixes.
- En mode Modifier : les blocs tremblent, « − » retire, « + Ajouter » remet un bloc retiré, et les blocs
  sans contenu ce jour-là (quête, récaps) apparaissent quand même, avec leur nom.
- La quête se déplace mais ne se retire pas. Elle est en rectangle, ou en carré au choix (demandé le 31/12).
- Carnet, Journal, Menu, Bobine : **Petit** (demi-largeur) ou **Bande** (toute la largeur).
- Réglage par personne, privé, synchronisé entre ses appareils.
- Sans modification, l'accueil reste comme aujourd'hui sur téléphone.

## Hors de ce lot
Nouveaux blocs (météo, phrases, vision board, cryptos à jour), taille « Large » au choix, autres accueils (Carnet).

## Approches
- **Retenue : glisser au doigt**, comme sur la maquette. Plus long à fiabiliser.
- Écartée : flèches ↑ ↓ comme dans le Carnet. Plus simple, moins agréable.

## Choix de construction
- On glisse par une poignée ⠿ : le reste de l'écran continue de défiler. La poignée répond aussi aux
  flèches du clavier.
- Pas de nouvelle dépendance.
- Enregistrement dans `userPrefs/home_<uid>` (privé) : aucune nouvelle règle de sécurité.
- Sur ordinateur, les blocs remplissent deux colonnes dans l'ordre choisi ; la répartition d'origine
  peut donc différer un peu de l'actuelle.
- Aucun fichier de `src/modules/` modifié.
