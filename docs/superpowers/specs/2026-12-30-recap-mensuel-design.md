# Le récap du mois et de l'année

## Pourquoi
Revivre le mois à la façon d'un « wrapped » : un peu sur Alex, un peu sur Antoine,
un peu sur les deux. Ton léger, une pointe de chambrage.

## Voulu / pas voulu
- Dans l'appli, chaque mois, et un grand récap en fin d'année.
- Trois chapitres : moi, l'autre, nous deux (« moi » = le profil connecté, en premier).
- Rien du Journal : ni textes, ni humeurs, ni série. `journalEntries` n'est jamais lu.
- Pas de notification, pas de partage hors de l'appli, pas de Bobine (module absent).
- Aucune donnée écrite ni modifiée. Aucun fichier des autres modules modifié.

## Façons de faire
- **Calculé à l'ouverture (retenu)** : rien à programmer ni à stocker, consultable après coup.
  Contrepartie : corriger une donnée ancienne change le récap de ce mois.
- Figé en base le dernier jour : stable, mais demande un déclencheur (serveur payant ou tâche).
- Fabriqué à la main depuis l'export : rapide une fois, à refaire chaque mois. Écarté par choix.

## Écran
- Cartes plein écran, une idée par carte : un gros chiffre, une phrase. Toucher pour avancer,
  retour et fermeture toujours possibles. Charte de l'appli, clair et sombre.
- Adresse `/recap/AAAA-MM`. Code dans `src/modules/recap/`, qui réutilise les règles
  de calcul des autres modules sans les modifier.
- Ouverture par une carte sur l'accueil, des 3 derniers jours du mois au 7 du mois suivant.
  Depuis le récap, flèches vers les mois précédents. *(choix de Claude)*
- Avant la fin du mois, le titre dit « jusqu'ici ». *(choix de Claude)*

- Vu jusqu'à la dernière carte, un récap quitte l'accueil (sur ce téléphone, par personne). Vu avant la
  fin du mois, il revient une fois terminé. Il reste accessible par « Nos récaps », dans le profil.

## Contenu
Chapitre d'une personne (le mien puis celui de l'autre) :
- habitudes perso : part réussie, plus longue série dans le mois, habitude la plus tenue,
  celle qui a le plus souffert ; points gagnés ;
- quête : jours cochés ;
- bingo : cases cochées et lignes complètes ;
- voyages perso du mois, s'il y en a.

Chapitre « nous deux » :
- habitudes communes : réussites et points d'équipe ;
- duel : comparaison des parts réussies ;
- quête du mois : thème et résultat ;
- bingo : la grille avec les cases de chacun, et qui a fait la première ligne ;
- voyages communs : destinations, jours partis, dépenses, une ou deux photos ;
- menu : repas prévus, plat le plus revenu.

Dernière carte : trois chiffres résumés, faite pour une capture d'écran.

Une carte sans donnée est sautée. Un mois sans rien affiche une seule carte qui le dit.

## Récap de l'année
Mêmes trois chapitres et mêmes règles, sur l'année civile, à l'adresse `/recap/AAAA`. En plus :
- le mois le plus réussi en habitudes, pour chacun et à deux ;
- le duel mois par mois, et qui l'emporte sur l'année ;
- les quêtes : combien réussies sur les quêtes lancées ;
- les bingos de l'année : cases et lignes de chacun, premières lignes gagnées ;
- les voyages : nombre, jours partis, pays, dépenses, le plus long, une photo par voyage ;
- les plats les plus revenus de l'année.

Sa carte sur l'accueil s'affiche du 29 décembre au 7 janvier, à côté de celle de décembre.
Il reste consultable ensuite. *(choix de Claude)*

## Règles de calcul
- Mois = dates locales du 1er au dernier jour.
- Habitudes : périodes dont la fin tombe dans le mois, calculées depuis la création
  (jokers justes) ; archivées comprises. Objectifs : progression ajoutée dans le mois.
- Voyages : ceux qui touchent le mois, hors annulés. Jours = jours dans le mois.
  Dépenses du voyage entier, comptées au mois du départ.
- Photos : chargées seulement pour les voyages du mois (elles sont lourdes).
- Bingo : mensuel à partir de janvier 2027, règles de `habitudes/bingo.ts` (la grille d'un mois
  reprend les défis des précédents). Avant cette date, ou sans aucune case cochée dans le mois,
  la carte est sautée. Le récap n'écrit rien.
- Objectifs : leur compteur, y compris l'avancée venant des habitudes liées, se calcule avec les
  règles de `habitudes/logic.ts`.
- Menu : les votes n'ont pas de date, ils ne servent donc pas au récap mensuel.
  Le menu est commun : rien par personne.

## Vérification
Calculs en fonctions pures, testés dans `tests/unit/recap.test.ts`, dont : mois vide,
voyage à cheval sur deux mois, habitude créée ou archivée en cours de mois.

## Laissé à la construction
Ordre fin des cartes, phrases, animations, choix des photos.
