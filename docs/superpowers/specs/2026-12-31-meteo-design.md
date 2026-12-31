# Déco du QG, lot 3b : météo

Demandée au questionnaire, approuvée le 31 décembre 2026. Les cryptos sont mises de côté : la ligne
d'Antoine ne change pas.

## Ce qui est construit
Une ligne discrète sous la ligne d'info, pour chacun, fixe comme elle :
`📍 Boulogne-Billancourt · 9° 🌧 · demain 7° / 12° ⛅` (maintenant ; demain mini / maxi).

La toucher ouvre une feuille « Météo » : chercher une ville, ou « 📍 Ma position ».

- Ville de départ : Boulogne-Billancourt. Chacun a la sienne.
- « Ma position » : lue seulement au toucher du bouton, arrondie à environ 5 km, gardée sur le téléphone
  seulement (jamais dans la base). Elle reste jusqu'au choix suivant.
- Ville choisie : privée (`userPrefs/meteo_<uid>`), elle suit d'un appareil à l'autre. Entre ville et
  position, le choix le plus récent l'emporte.
- Actualisation à l'ouverture et au retour sur l'appli si les données ont plus de 3 heures.
- Sans réseau : dernière valeur connue, avec « au JJ/MM HH:MM ». Jamais de valeur d'un autre lieu, ni un
  « demain » déjà passé.
- Sans aucune donnée : « 📍 {ville} · météo indisponible », toujours touchable.

## Approches
- **Retenue (choix 2) : ville, avec bouton « Ma position ».**
- Écartée : ville seulement. Il faut penser à la changer en voyage.
- Écartée : position automatique. La position partirait à chaque ouverture.

## Choix de construction
- Open-Meteo (prévisions et recherche de ville) : gratuit, sans clé ; la feuille affiche
  « Données Open-Meteo.com ».
- Aucun serveur, aucune règle, aucune dépendance. Aucun fichier de `src/modules/` modifié.
- Testé avec des réponses simulées : le service n'est pas joignable depuis l'environnement de construction.
