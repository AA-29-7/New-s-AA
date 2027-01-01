# Déco du QG, lot 3a : bloc « À faire »

Approuvé le 31 décembre 2026. Premier chantier du lot 3 ; suivront météo et cryptos, les phrases d'Alex,
le vision board, puis l'IA pour Antoine.

## Pourquoi
Au questionnaire, Alex et Antoine veulent voir d'abord ce qui attend une action de leur part.

## Ce qui est construit
Un bloc « 📌 À faire » en haut de l'accueil, pleine largeur, déplaçable et retirable.

Lignes automatiques, présentes seulement tant que la chose reste à faire :

| Ligne | Quand | Au toucher |
|---|---|---|
| Choisir le défi du mois | à mon tour, jusqu'au 7, aucun défi | la quête |
| Répondre au défi de {autre} | défi proposé par l'autre | la quête |
| Proposer un autre défi | mon défi a été refusé | la quête |
| Cocher le défi du jour | défi accepté, pas coché aujourd'hui | la quête |
| Faire le bilan du mois | dernier jour, défi accepté, sans bilan | la quête |
| N habitude(s) à cocher | habitudes du jour non faites | /habitudes |
| Prévoir le repas de ce soir | aucun repas du soir prévu | /menu |
| Regarder {le récap} | récap affiché sur l'accueil, pas vu | /recap/… |

Mes trucs : ajouter, cocher, supprimer. Non coché, il reste les jours suivants ; coché, il disparaît le
lendemain. Privés : chacun ne voit que les siens.

Sans ligne ni truc : « Rien ne t'attend », et le champ d'ajout reste.

## Hors de ce lot
Confier un truc à l'autre, échéances, rappels, notifications.

## Approches
- **Retenue : un document privé par truc dans `userPrefs`.** Aucune nouvelle règle ; deux appareils ne
  s'écrasent pas.
- Écartée : une nouvelle collection partageable. Utile seulement pour confier un truc à l'autre.
- Écartée : une seule liste dans un document. Un appareil en retard effacerait des trucs.

## Choix de construction
- « La quête » : la page descend jusqu'à la carte de la quête, déjà sur l'accueil.
- Menu, Habitudes et récaps sont lus, jamais modifiés.
- Chez qui a déjà réorganisé son accueil, le bloc apparaît en haut.
