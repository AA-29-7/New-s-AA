import { useMemo } from 'react'
import { useCollection, useRepo, useScope } from '../../lib/data'
import { useToast } from '../../shared/ui'
import type { FinanceDoc, Plan, Reglages, Suivi } from './types'
import { docIds, financeWrites } from './writes'

export function useFinances() {
  const { uid } = useScope()
  const { docs, loading, error } = useCollection<FinanceDoc>('financeDocs')
  const repo = useRepo<FinanceDoc>('financeDocs')
  const toast = useToast()

  return useMemo(() => {
    const ids = docIds(uid)
    const lire = (id: string) => docs.find((d) => d.id === id)
    const p = lire(ids.plan)
    const plan = p?.etapes && p.repartition && p.comptes && p.reperes ? ({ ...p, explications: p.explications ?? [] } as unknown as Plan) : null
    const suivi: Suivi = lire(ids.suivi) ?? {}
    const w = financeWrites(repo, uid)
    // Sans attendre (hors connexion, la promesse ne se résout qu'au retour du réseau).
    // L'erreur n'est pas journalisée : elle peut citer le contenu.
    const fire = (ecriture: Promise<unknown>) => void ecriture.catch(() => toast('Enregistrement refusé'))
    return {
      loading,
      error,
      reglages: (lire(ids.reglages) ?? {}) as Reglages,
      plan,
      faites: suivi.faites ?? [],
      mois: suivi.mois ?? [],
      setMontant: (...a: Parameters<typeof w.setMontant>) => fire(w.setMontant(...a)),
      setChoix: (...a: Parameters<typeof w.setChoix>) => fire(w.setChoix(...a)),
      importer: (...a: Parameters<typeof w.importer>) => fire(w.importer(...a)),
      setEtape: (...a: Parameters<typeof w.setEtape>) => fire(w.setEtape(...a)),
      setMois: (...a: Parameters<typeof w.setMois>) => fire(w.setMois(...a)),
    }
  }, [uid, repo, docs, loading, error, toast])
}

export type Finances = ReturnType<typeof useFinances>
