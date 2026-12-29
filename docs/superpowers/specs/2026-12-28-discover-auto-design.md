# Discover alimenté automatiquement — design (validé)

## But
Ouvrir Discover et y trouver des offres récentes sans copier-coller. Coût : 0 € en plus de l'abonnement Claude.

## Fonctionnement
1. Une tâche planifiée Claude cherche des offres tous les 3 jours (départ de Paris par défaut).
2. Elle dépose la liste (JSON, même format que « + Offres ») sur la branche `claude/offres`, jamais `main`.
3. Chaque jour, une action GitHub partie de `preprod` (protégée) vérifie la liste (`parseOffers`) et l'écrit dans `tripOffers` de la préprod,
   avec la clé déjà enregistrée en secret. La tâche Claude ne voit jamais cette clé.
4. Discover affiche les nouvelles offres sans rechargement.

## Règles de recherche (reprises de `comparatif-voyage`)
- Connecteurs SlickTrip, Kiwi.com, lastminute.com, Booking.com, plus recherche web (trains, activités).
- Jamais de prix inventé ; prix pour deux, taxes comprises, avec lien et date du relevé.
- Recherche seulement : ni panier, ni paiement, ni suivi de prix.
- Les règles sont recopiées dans la consigne de la tâche : elle ne dépend pas du skill.
- `planification-voyage` sert après « Préparer ce voyage », pas pour alimenter Discover.

## Ménage
- Une offre automatique est retirée après 9 jours, sauf si l'un des deux l'a enregistrée (♥).
- Écartée par l'un des deux, elle est alors masquée pour les deux, sans être supprimée.
- Une destination écartée par l'un des deux, ou déjà présente, n'est pas rajoutée.
- Les offres ajoutées à la main ne sont pas touchées.

## Bouton « Nouvelle recherche »
Il ouvre la page de la tâche planifiée sur claude.ai, où l'on touche « Run now ».
Il ne marche que pour la personne propriétaire de la tâche.

## Approches
| Approche | Pour / contre | Choix |
|---|---|---|
| A. Tâche Claude → branche → action GitHub | Automatique, clé non exposée / liste visible dans le dépôt | Retenue |
| B. Tâche Claude écrit dans Firestore | Plus simple / clé donnant accès à toute la base, Journal compris | Écartée |
| C. Tâche Claude, puis copier-coller | Rien à développer / pas automatique | Écartée |

Bouton : lancer la recherche directement depuis l'appli demanderait une clé dans l'appli ou un serveur
payant. Écarté.

## Contraintes et non-buts
- Le dépôt est public : les offres déposées y sont visibles. Aucune donnée personnelle dans la liste.
- Pas de notification, pas de réservation, pas de déploiement en production.
- L'action GitHub ne lit de `claude/offres` que la liste ; la clé est réservée à `preprod`.
