# Déco du QG, lot 3c : les phrases d'Alex

Approuvé le 31 décembre 2026. Au questionnaire, Alex veut changer la citation et ajouter ses phrases.

## Ce qui est construit
- La citation d'Alex, sur l'accueil, se touche et ouvre « Mes phrases » : écrire, ajouter, supprimer.
- **Deux jours sur trois, une de ses phrases ; le troisième, une citation célèbre** (choix d'Alex). Ses
  phrases passent à tour de rôle, dans l'ordre d'ajout (6 phrases : chacune revient tous les 9 jours).
- Sans phrase : les citations célèbres seules, comme aujourd'hui.
- Ses phrases s'affichent sans auteur.
- Privées : un document par phrase (`userPrefs/phrase_<uid>_…`). Jamais écrites dans le code (dépôt public).
  Comme le reste, la personne qui gère la base peut techniquement les lire.
- Antoine ne change pas.

## Hors de ce lot
Modifier une phrase (on la supprime et on la réécrit), liste « en réserve » (écartée par Alex).

## Approches
- **Retenue : les citations célèbres comblent les trous, un jour sur trois.** Une phrase ne revient pas trop vite.
- Écartée : liste « en réserve » activable à la main. Plus de gestion.
- Écartée : ses phrases seules. Avec 6 phrases, chacune reviendrait chaque semaine.

## Choix de construction
- Le tour avance les jours « à elle » où l'appli est ouverte ; ajouter ou supprimer ne change pas la phrase
  du jour, et une nouvelle phrase passe à son tour.
- La ligne du jour est gardée sur son téléphone et le serveur est attendu avant d'en choisir une (3 s au
  plus), pour qu'elle ne change pas sous les yeux.
- 300 caractères au plus. Aucune règle, aucune dépendance, aucun fichier de `src/modules/` modifié.
