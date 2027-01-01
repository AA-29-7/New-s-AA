# Module Mes finances

Plan financier privé d'une seule personne (`only: 'antoine'` dans `src/app/modules.tsx`, et surtout
`isAntoine` dans `firestore.rules`). Aucune donnée réelle dans le dépôt : tout entre par l'application.

- Données : collection `financeDocs` : `<uid>_reglages` (montants), `<uid>_plan` (contenu importé),
  `<uid>_suivi` (étapes faites, mois validés). Toujours `visibility: 'private'`, jamais exportées.
- `logic.ts` : calculs, hypothèses datées et contrôle de l'import. `writes.ts` : écritures. `store.ts` : hook.
- Alimentation automatique : `<uid>_cle` (clé publique et clé privée chiffrée) et `<uid>_releve`
  (enveloppe). `crypto.ts` et `releve.ts` sont aussi lus par les scripts. Voir `docs/finances-auto.md`.
- Gamification : progression des étapes et série de mois validés.
- Ouvrir à une deuxième personne : changer `only` et la règle Firestore.
