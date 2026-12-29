# Carnet de voyage : conception (suite du build)

Source : questionnaire rempli le 2026-12-28 et lecture de la branche `preprod`.

## But
Préparer le prochain voyage (échéance : fin mars 2027), avec les anciens voyages
consultables et une navigation simple. Réussi si on peut préparer ce voyage dans
l'app ; raté sinon, même si « tout marche ».

## Décisions reprises des réponses
- Budget : gratuit, au plus 5 € par mois. Une seule base (la préprod) pour les vraies données.
- Toutes les données de démonstration du Carnet disparaissent.
- Créer un voyage demande seulement la destination et commun / perso (dates facultatives).
- Sans dates : une « idée ». Avec dates : voyage actif. Le bouton « On part ! » demande les dates.
- Modifier, archiver, annuler sans supprimer, dupliquer, supprimer (avec avertissement).
  Les deux personnes peuvent tout faire sur un voyage commun.
- « Sur place » s'ouvre depuis le voyage : la barre passe à 4 onglets.
- Dépense : on la touche pour changer montant, catégorie, payeur, date, libellé ou la supprimer.
- Partage : 50/50, autre part, ou dépense pour une seule personne. « Commun » n'entre pas
  dans « qui doit quoi ». Vols et hôtel comptent. Devise : un taux par voyage, le plus récent possible.
- Après un règlement, seul le nouveau solde reste dû.
- Étapes les plus utilisées : Destination, Dates, Budget, Vols, Hébergement, Documents.
- Carte : coller un lien Google Maps ; export d'une liste vers Google.
- Documents : numéro et lien, pas de fichier.
- IA : copier-coller avec Claude (0 €).
- Reprise : bouton « Importer » réutilisable, catégories converties vers les 7 actuelles,
  avec le texte de détail. Sources : Excel, Tricount, photos.
- Sauvegarde : bouton « Télécharger mes données » et rappel régulier.
- Livraison : gros lots, demande de fusion préparée, clics expliqués pas à pas.
- Téléphones : iPhone et Android, plus Mac.

## Discover : comment le rendre réel
| Option | Ce que ça donne | Coût | Limite |
|---|---|---|---|
| A. Recherche Claude importée | Offres réelles datées, collées dans l'app | 0 € | À relancer à la main |
| B. Tâche Claude programmée | La recherche se lance seule, on colle le résultat | 0 € | Elle n'écrit pas dans la base sans clé |
| C. Robot quotidien + API de prix | Fil à jour sans rien faire | À vérifier | Amadeus « self-service » a fermé le 17 juillet 2026 ; les remplaçants sont à tester |
| D. Liens pré-remplis (vols, trains, hôtels) | Vrais prix sur le site ouvert | 0 € | Pas de prix dans l'app |

**Recommandation : A + D.** Attente de validation avant le plan du lot 2.

## Découpage
1. **Lot 1, préparer le prochain voyage** : préprod réparée, démo retirée, créer / gérer un voyage,
   « Sur place » dans le voyage.
2. **Lot 2, Discover réel et IA** : option retenue ci-dessus, demandes Claude enrichies
   (rythme, goûts, à éviter, raison du départ), aide destination / budget / vols / itinéraire / infos.
3. **Lot 3, dépenses et historique** : corriger / supprimer, parts, devises, solde global, alerte budget,
   import (Excel, Tricount, relevé bancaire lu par Claude), sauvegarde.
4. **Lot 4, confort** : photos (couverture, légendes, lien Drive au-delà de 20), carnet en PDF,
   partage famille, Maps, statistiques, icône, notifications (cadrage seulement).

## Limites connues
- Google ne permet pas de créer une liste Maps enregistrée par programme : l'export sera un
  fichier à importer dans Google My Maps.
- « Commun » ou « perso » ne se change pas après la création (règles de sécurité) : on duplique.
