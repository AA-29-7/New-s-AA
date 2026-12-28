# Notifications du Carnet — cadrage (rien n'est codé)

Demande : pas de notifications pour l'instant, seulement savoir ce que ça coûterait.

| Idée | Ce qu'il faut | Coût |
|---|---|---|
| Rappels dans l'appli (sauvegarde, budget dépassé) | Déjà en place : bandeaux à l'ouverture | 0 € |
| Rappel avant le départ | Ajouter la date au calendrier du téléphone (fichier `.ics`) | 0 € |
| Vraie notification « push » | Un serveur qui envoie : Cloud Functions, donc forfait Blaze (carte bancaire) | proche de 0 € à deux, mais à surveiller |
| Push sans Blaze | Tâche planifiée GitHub Actions + Firebase Cloud Messaging ; clé de service à garder en secret | 0 €, plus fragile |

Sur iPhone, les notifications ne marchent que si l'appli est ajoutée à l'écran d'accueil.
Recommandation : en rester aux bandeaux, puis le fichier `.ics` si un rappel manque.
