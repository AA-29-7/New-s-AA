# Journal, lot 1 — description à valider

## Pourquoi
Garder des souvenirs et des gratitudes, idéalement chaque jour, et pouvoir se vider la tête, sans pression.
Des essais précédents ont été abandonnés : la page doit être courte et ne jamais culpabiliser.
Réussite à trois mois : les statistiques le montrent.

## Dans ce lot
Deux onglets sous la puce « 🔒 Privé · toi seul » : **Aujourd'hui** et **Calendrier**.

### Aujourd'hui
1. **Comment tu te sens ?** en premier : serein, content, fier, fatigué, stressé, triste, en colère, bof
   (émoji + mot). Un toucher choisit ; on peut en garder plusieurs.
   **« + » ajoute une humeur à soi** : un émoji, un mot, une couleur parmi les gommettes. Elle reste dans sa
   liste, visible de soi seul. On peut la retirer de la liste ; les jours passés la gardent.
2. **Ta fierté du jour** : une ou deux lignes.
3. **Ta journée** : texte libre (la dictée du clavier du téléphone fonctionne).
4. **Question du jour** sous « Ta journée », la même toute la journée, avec « Une autre question ».
   Thèmes : travail, couple, famille et amis, corps et santé, projets, voyages, argent.

Rien n'est obligatoire. L'enregistrement est automatique. Une page par jour.

### Calendrier
- Le mois, un rond par jour : émoji de la première humeur et couleur associée. Un jour écrit sans humeur
  a un point. Flèches pour changer de mois, pas de jour futur.
- Toucher un jour passé ouvre sa page, à lire ou à modifier à tout moment.

### Série 🔥
- Un jour compte dès qu'il contient au moins une humeur ou un texte. Rattraper un jour passé le fait compter.
- Un joker par semaine (lundi à dimanche) : un jour manqué est pardonné, la série continue sans le compter.
- Aujourd'hui pas encore rempli ne casse rien. Aucun message quand la série s'arrête.

### Accueil
La carte Journal affiche la question du jour et le cadenas, jamais le contenu ni la série.

## Confidentialité
- `journalEntries`, `ownerId` = auteur, `visibility: 'private'` (déjà imposé par `firestore.rules`).
- Pas de chiffrement (choix du 2026-12-29) : la personne qui gère la base peut techniquement lire.
- Aucun texte du Journal hors du Journal : ni accueil, ni quête, ni récap. La sauvegarde de l'appli ne contient pas le Journal (décidé après relecture).

## Construction
- Tout dans `src/modules/journal/` ; seul branchement extérieur : l'entrée Journal de `src/app/modules.tsx`.
- Un document par personne et par jour, identifiant `<uid>_<AAAA-MM-JJ>`, champs `date`, `moods[]`,
  `proud`, `story`. Les humeurs ajoutées sont dans un document `<uid>_humeurs` de la même collection, donc
  privées elles aussi. Accès par `src/lib/data/`. Hors connexion : le cache existant.
- Charte : tokens `--journal-*`, gommettes, ton calme. Une couleur n'est jamais le seul signe.
- Calculs (série, calendrier, question du jour) en fonctions pures, testées dans `tests/unit`.

## Approches envisagées
- **A, l'essentiel seul** : le plus rapide, mais aucune statistique alors que c'est le critère de réussite.
- **B, avec calendrier et série** : retenue. Les humeurs se voient dès le début, la page reste courte.
- **C, tout d'un coup** : complet, mais long à construire et page chargée (risque d'abandon).

## Plus tard (pas dans ce lot)
Vide ton sac (garder ou brûler pour de bon), gratitudes, sommeil, énergie, note, intention, notes rapides,
code à l'ouverture, rappel si rien n'est écrit, courbe d'humeur et « ce qui revient les bons jours »,
« il y a un an », bilan du mois, recherche, filtres et étiquettes, photos, lieu, musique, lien vers un voyage,
mémo vocal, aide par IA à la demande, livre de l'année.

## Laissé à la construction
Liste des questions, couleurs par humeur parmi les gommettes, mise en page dans le respect de la charte.
