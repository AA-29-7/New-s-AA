import { useMemo } from 'react'
import { useCollection, useRepo, useScope } from '../../lib/data'
import { useToast } from '../../shared/ui'
import { avecReleve } from './releve'
import type { FinanceDoc, Plan, Reglages, Suivi } from './types'
import { useReleve } from './useReleve'
import { docIds, financeWrites } from './writes'

export function useFinances() {
  const { uid } = useScope()
  const { docs, loading, error, fromCache } = useCollection<FinanceDoc>('financeDocs', { metadata: true })
  const repo = useRepo<FinanceDoc>('financeDocs')
  const toast = useToast()
  const cle = docs.find((d) => d.id === docIds(uid).cle)?.cle
  const auto = useReleve(uid, cle, docs.find((d) => d.id === docIds(uid).releve)?.enveloppe)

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
    // Le relevé remplit ce qui n'a pas été saisi à la main.
    const { reglages, duReleve, remplaces } = avecReleve((lire(ids.reglages) ?? {}) as Reglages, auto.releve)
    return {
      loading: loading || auto.etat === 'chargement',
      error,
      reglages,
      duReleve,
      remplaces,
      auto,
      cle,
      horsLigne: fromCache,
      /** Comptes du relevé automatique, sinon ceux du plan importé. */
      comptes: auto.releve ? { date: auto.releve.date, groupes: auto.releve.groupes } : plan?.comptes,
      plan,
      faites: suivi.faites ?? [],
      mois: suivi.mois ?? [],
      setCle: (...a: Parameters<typeof w.setCle>) => fire(w.setCle(...a)),
      setMontant: (...a: Parameters<typeof w.setMontant>) => fire(w.setMontant(...a)),
      setChoix: (...a: Parameters<typeof w.setChoix>) => fire(w.setChoix(...a)),
      importer: (...a: Parameters<typeof w.importer>) => fire(w.importer(...a)),
      setEtape: (...a: Parameters<typeof w.setEtape>) => fire(w.setEtape(...a)),
      setMois: (...a: Parameters<typeof w.setMois>) => fire(w.setMois(...a)),
    }
  }, [uid, repo, docs, loading, error, toast, fromCache, cle, auto.etat, auto.releve, auto.publique, auto.envoye])
}

export type Finances = ReturnType<typeof useFinances>
