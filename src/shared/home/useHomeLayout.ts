/** Disposition de mon accueil : `userPrefs/home_<uid>`, privé, suit d'un appareil à l'autre. */
import { useCallback, useEffect, useMemo } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { useStored } from '../lib/localStore'
import { resolve, type Layout, type Saved } from './layout'

type HomeDoc = BaseDoc & Saved

export function useHomeLayout(defaults: string[]) {
  const { uid } = useScope()
  const { docs, loading } = useCollection<HomeDoc>('userPrefs')
  const prefs = useRepo<HomeDoc>('userPrefs')
  const id = `home_${uid}`
  const doc = docs.find((d) => d.id === id)
  // Dernière disposition connue, gardée sur l'appareil : sinon l'accueil d'origine apparaît un instant.
  const [cached, setCached] = useStored<Saved | null>(`qg_home_${uid}`, null)
  useEffect(() => {
    if (!loading) setCached(doc ? { order: doc.order, hidden: doc.hidden, band: doc.band } : {})
  }, [loading, doc, setCached])
  const saved = loading ? cached : doc
  const layout = useMemo(() => resolve(saved ?? undefined, defaults), [saved, defaults.join()])
  const save = useCallback(
    (next: Layout) => {
      prefs.upsert(id, { ...next, ownerId: uid, visibility: 'private' }).catch((e) => reportDataError('userPrefs', e))
    },
    [prefs, id, uid],
  )
  // `ready` : faux au tout premier chargement, tant qu'on ne sait pas encore quoi montrer.
  return { layout, save, loading, ready: !loading || cached != null }
}
