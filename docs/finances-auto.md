# Mes finances : alimentation automatique

## Fonctionnement

1. Une tâche planifiée Claude lit les comptes et écrit un relevé **hors de tout dépôt**.
2. `scripts/finances-seal.mjs` le chiffre avec la clé publique (`releve.enc.json`).
3. La tâche pousse ce seul fichier sur la branche `claude/finances`.
4. L'action « Importer le relevé » le dépose dans Firestore (préprod), sans pouvoir le lire.
5. L'application le déchiffre sur les appareils déverrouillés et le garde en mémoire seulement.

## Ce que le chiffrement protège, et ce qu'il ne protège pas

- Illisible sur GitHub, dans les journaux des actions et dans la console Firebase.
- **La tâche Claude voit les comptes en clair** : ils figurent dans l'historique de sa session.
- Qui peut **modifier le site** (fusion dans `preprod`, projet Firebase) peut y ajouter du code qui capte la phrase.
- Avec la clé publique et le droit d'écrire dans le dépôt, on peut envoyer un **faux relevé** (sans lire les vrais).
- Les enveloppes restent dans l'historique public. Qui obtient la clé chiffrée (console Firebase) peut essayer des
  phrases : prendre 5 mots au hasard au moins.
- Les montants saisis à la main et le plan collé restent **en clair** dans Firestore.

## Mise en route, dans l'ordre

1. Fusionner dans `preprod` et attendre le déploiement.
2. Dans l'appli : Mes finances → Repères → Alimentation automatique → Configurer, choisir la phrase, puis « Copier ».
3. Créer la branche `claude/finances` à partir de `preprod` (elle doit contenir `import-finances.yml`).
4. Créer la tâche planifiée avec la consigne ci-dessous, en y collant la clé publique (pas dans le dépôt).
5. Après le premier relevé : « Revenir au relevé » sur les montants saisis avant, et réimporter le plan avec
   `"groupes": []` pour retirer les comptes en clair.

## Consigne de la tâche planifiée

> Lis mes comptes. Écris le relevé dans un dossier temporaire hors du dépôt, au format ci-dessous.
> Lance `FINANCES_PUBLIC_KEY=<clé publique> node scripts/finances-seal.mjs <relevé> <dossier temporaire>/releve.enc.json`,
> puis supprime le relevé en clair. Sur la branche `claude/finances`, remplace `releve.enc.json`, commite ce seul
> fichier (message « Relevé ») et pousse. Ne recopie aucun montant ni nom de compte ailleurs : ni réponse, ni message
> de commit, ni fichier.

```json
{ "version": 1, "date": "2000-01-01", "livrets": 0, "actions": 0, "depenses": null,
  "groupes": [{ "nom": "…", "lignes": [{ "nom": "…", "detail": "…", "montant": 0 }] }] }
```

`depenses` (ou tout montant) vaut `null` s'il n'est pas connu : rien n'est alors remplacé.

## Oubli de la phrase ou appareil perdu

- Phrase oubliée : « Recréer une clé », donner la nouvelle clé publique à la tâche, attendre le relevé suivant.
- « Verrouiller cet appareil » ou la déconnexion effacent la clé de l'appareil.
