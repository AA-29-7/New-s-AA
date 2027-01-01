/** Déco des deux personnes : un document `userStyle/<uid>`, écrit par son seul propriétaire. */
import { useCallback, useMemo } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import type { Deco } from './logic'

type DecoDoc = BaseDoc & Deco

export function useDeco() {
  const { uid } = useScope()
  const { docs } = useCollection<DecoDoc>('userStyle')
  const styles = useRepo<DecoDoc>('userStyle')
  const mine: Deco | undefined = useMemo(() => docs.find((d) => d.id === uid), [docs, uid])
  const theirs: Deco | undefined = useMemo(() => docs.find((d) => d.id !== uid), [docs, uid])
  const save = useCallback(
    (patch: Deco) => {
      styles.upsert(uid, { ...patch, ownerId: uid, visibility: 'household' }).catch((e) => reportDataError('userStyle', e))
    },
    [styles, uid],
  )
  return { mine, theirs, save }
}
