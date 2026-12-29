# Module Journal

Journal personnel, strictement privé : page du jour (humeurs, fierté, journée, question du jour),
calendrier des humeurs et série (un joker par semaine).

- Données : collection `journalEntries`, un document `<uid>_<AAAA-MM-JJ>` par jour et `<uid>_humeurs`
  pour les humeurs ajoutées. Toujours `visibility: 'private'`.
- `logic.ts` : règles pures. `writes.ts` : écritures. `store.ts` : hook.
- L'accueil affiche seulement la question du jour, sans lire aucune page.
