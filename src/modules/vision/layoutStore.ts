/** Disposition de la page Vision : `vision/<uid>_layout`, privé, suit d'un appareil à l'autre. */
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { resolve, type Layout, type Saved } from '../../shared/home/layout'

type LayoutDoc = BaseDoc & Saved

export function useVisionLayout(defaults: string[]) {
  const { uid } = useScope()
  const { docs } = useCollection<LayoutDoc>('vision')
  const repo = useRepo<LayoutDoc>('vision')
  const id = `${uid}_layout`
  // `band` : les objectifs réduits en « Petit » (ils sont en « Bande » d'origine).
  const layout = resolve(docs.find((d) => d.id === id), defaults)
  const save = ({ order, band }: Layout) => {
    repo.upsert(id, { order, band, ownerId: uid, visibility: 'private' }).catch((e) => reportDataError('vision', e))
  }
  return { layout, save }
}
