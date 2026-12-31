/** Les phrases d'Alex : un document privé par phrase dans `userPrefs` (`phrase_<uid>_…`). */
import { useEffect, useMemo } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { useStored } from '../lib/localStore'
import { sortPhrases, type Phrase } from './logic'

type PhraseDoc = BaseDoc & Phrase

const fire = (p: Promise<unknown>) => void p.catch((e) => reportDataError('userPrefs', e))

export function usePhrases() {
  const { uid } = useScope()
  const { docs, loading } = useCollection<PhraseDoc>('userPrefs')
  const prefs = useRepo<PhraseDoc>('userPrefs')
  const prefix = `phrase_${uid}_`
  const live = useMemo<Phrase[]>(
    () => sortPhrases(docs.filter((d) => d.id.startsWith(prefix))).map(({ id, text, createdAt }) => ({ id, text, createdAt })),
    [docs, prefix],
  )
  // Liste gardée sur le téléphone : la phrase du jour ne change pas sous les yeux au chargement.
  const [cached, setCached] = useStored<Phrase[] | null>(`qg_phrases_${uid}`, null)
  useEffect(() => {
    if (!loading) setCached(live)
  }, [loading, live, setCached])

  return {
    phrases: loading ? (cached ?? []) : live,
    ready: !loading || cached != null,
    add(text: string) {
      const clean = text.trim()
      if (!clean) return
      const id = `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
      fire(prefs.upsert(id, { text: clean, createdAt: new Date().toISOString(), ownerId: uid, visibility: 'private' }))
    },
    remove(id: string) {
      fire(prefs.remove(id))
    },
  }
}
