# Habitudes V1 : évolution du module et gamification

## Intention
Alex et Antoine suivent leurs habitudes solo et communes, et la gamification
(séries, points, niveau, duel) donne envie de tenir. On fait évoluer le module
existant sans le remplacer. PWA mobile d'abord, utilisable hors connexion.

## Approches envisagées
- Remplacer le module : plus simple, mais perd catégories, calendrier, récaps.
- **Faire évoluer le module (retenu)** : garde les écrans ; la demande V1
  l'emporte sur les règles et les données.
- Second module à côté : écarté, les deux se disputeraient `habits`.

## Contraintes
- Branche `habitudes` partie de `preprod` (`main` n'a pas le socle).
- Rien sur `main`, aucune fusion, aucun déploiement.
- Aucun appel Firebase hors de `src/lib/data/`. Style : charte et tokens CSS.
- Aucun autre module modifié. Exports du module inchangés (`modules.tsx` intact).

## Hors périmètre
Badges, récompenses, univers, envoi réel de rappels, bouton d'export,
suppression d'habitude, réordonnancement des catégories.

## Données
`habits/{id}` : hid, ownerId (uid | null = commune), visibility 'household',
type ('daily' | 'weekly' | 'quantity' | 'goal'), nom, emoji, color, categoryId,
cible?, unite?, joursSouhaites? (7 booléens, lundi d'abord), echeance?,
reminder, createdAt et archivedAt? (dates locales 'YYYY-MM-DD').

`habitChecks/{habitId}_{uid}_{date}` : hid, ownerId (qui coche), visibility
'household', habitId, date, valeur.
- daily, weekly : valeur 1. Décocher supprime le document.
- quantity : total du jour.
- goal : quantité ajoutée ce jour-là (négative pour corriger une erreur) ;
  l'avancement est la somme. Pas d'étapes : `etapes` et `etapeId` de la demande
  initiale sont abandonnés au profit du compteur.

Cocher deux fois écrit le même identifiant : pas de doublon.
`habitCategories` est conservée. `habitLogs` et `habitGoals` ne sont plus lues par
l'application mais restent dans les règles et l'export : rien n'est effacé. Un
ancien document `habits` sans `type` est ignoré, sans être supprimé.

Type non modifiable après création. Modifier la cible recalcule le passé.

## Règles métier (fonctions pures, `logic.ts`)
Périodes : le jour (daily, quantity) ou la semaine lundi-dimanche (weekly).
- daily : cochée. quantity : valeur >= cible. weekly : au moins `cible` coches.
- Commune : les deux remplissent la condition.
- Saisie : aujourd'hui ou la veille, jamais avant la création.
- Une période est **ouverte** tant qu'un de ses jours est encore cochable.
  Ouverte et non réussie : neutre.
- Les périodes partent de la création. La semaine de création et la période
  de l'archivage comptent si réussies, jamais comme échec. Après l'archivage,
  plus rien ; les points acquis restent.
- Joker : 2 par mois calendaire et par habitude, appliqués aux premiers échecs
  du mois. Semaine : mois de son dimanche. La série est préservée, pas augmentée.
- Série : périodes réussies consécutives. goal : pas de série.
- Jours souhaités (weekly, facultatifs) : simple repère, sans effet sur le calcul.
- Points : 10 par période réussie. goal : 10 par quart de la cible atteint
  (40 au plus), recalculés si le compteur baisse. Commune en goal : chacun son
  compteur, le quart compte quand les deux l'ont atteint.
- Score d'équipe : points des communes. Niveau : 1 + score / 100 (entier).
- Duel : semaine en cours, habitudes perso hors goal. Périodes fermées ou déjà
  réussies ; % = réussies / total. Un échec couvert par un joker reste un échec.
  Sans période éligible : « — ».

## Sécurité (`firestore.rules`)
- `habits` : lecture par le foyer ; modification par le propriétaire, ou par les
  deux si commune ; aucune suppression.
- `habitChecks` : lecture par le foyer. Écriture seulement si ownerId = moi,
  identifiant = `habitId_uid_date`, et l'habitude est à moi ou commune.
  Suppression de ses propres coches seulement.
- La limite « veille » est appliquée par l'application seulement : les règles
  refuseraient sinon une coche hors connexion synchronisée tard.

## Écrans
1. **Aujourd'hui** : « Par qui » / « Par thème » conservés. Bascule Aujourd'hui /
   Hier. Coche en un geste, saisie de quantité, état de la coche de l'autre sur
   les communes, habitudes de l'autre en lecture seule. Les objectifs restent
   dans leur onglet. L'anneau compte les daily et quantity, et les weekly dont
   la cible de la semaine n'est pas atteinte ou qui sont cochées ce jour.
2. **Fiche** : créer, modifier, archiver, historique des périodes (réussie,
   ratée, couverte). Jours souhaités pour weekly. Interrupteur « Rappel »
   conservé, avec la mention « bientôt ».
3. **Scores** (ex-Séries) : en tête score d'équipe et niveau, duel, séries,
   habitudes communes. Dessous, calendrier et récaps (Moi / l'autre), sur les
   daily et quantity. Ils remplacent les vues « Nous » et « Duel ».
4. **Objectifs** : compteurs, saisie de l'avancement, « + Nouvel objectif »
   fonctionnel.

Carte d'accueil et démo (`VITE_SEED_DEMO`) adaptées au nouveau modèle, avec de
nouveaux identifiants pour ne pas heurter les anciens documents de préprod.

## Vérification
- Vitest : joker, changement de mois, semaine lundi-dimanche, veille, commune à
  une seule coche, paliers du compteur, duel.
- Émulateur : règles de sécurité, pas de doublon.
- Hors connexion : coche visible aussitôt puis synchronisée.
- Export JSON : `habits` et `habitChecks` présents.

## Fichiers partagés modifiés
`firestore.rules`, `src/lib/data/types.ts`, `src/lib/data/README.md`,
`tests/data-layer.test.ts`, `docs/decisions.md` (entrée demandée, mot pour mot,
plus une seconde pour le compteur et les jours souhaités).

## Laissé au réalisateur
Découpage des composants, mise en page de détail, contenu de la démo.
