/** Disposition de mon accueil : `userPrefs/home_<uid>`, privé, suit d'un appareil à l'autre. */
import { useCallback, useMemo } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { resolve, type Layout, type Saved } from './layout'

type HomeDoc = BaseDoc & Saved

export function useHomeLayout(defaults: string[]) {
  const { uid } = useScope()
  const { docs, loading } = useCollection<HomeDoc>('userPrefs')
  const prefs = useRepo<HomeDoc>('userPrefs')
  const id = `home_${uid}`
  const layout = useMemo(() => resolve(docs.find((d) => d.id === id), defaults), [docs, id, defaults.join()])
  const save = useCallback(
    (next: Layout) => {
      prefs.upsert(id, { ...next, ownerId: uid, visibility: 'private' }).catch((e) => reportDataError('userPrefs', e))
    },
    [prefs, id, uid],
  )
  return { layout, save, loading }
}
