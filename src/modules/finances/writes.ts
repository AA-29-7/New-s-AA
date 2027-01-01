import type { repo as dataRepo } from '../../lib/data/repo'
import type { Choix, FinanceDoc, Montant, Plan } from './types'

type FinanceRepo = ReturnType<typeof dataRepo<FinanceDoc>>

export const docIds = (uid: string) => ({ reglages: `${uid}_reglages`, plan: `${uid}_plan`, suivi: `${uid}_suivi` })

/** Écritures champ par champ : le téléphone et l'ordinateur ne s'écrasent pas. */
export function financeWrites(repo: FinanceRepo, uid: string) {
  const ids = docIds(uid)
  // Le défaut du dépôt est « partagé » : tout est forcé en privé.
  const prive = { visibility: 'private' as const, ownerId: uid }
  return {
    setMontant: (champ: Montant, valeur: number | null) => repo.upsert(ids.reglages, { [champ]: valeur, ...prive }),
    setChoix: (choix: Choix) => repo.upsert(ids.reglages, { choix, ...prive }),
    /** Toutes les listes du plan sont écrites : Firestore les remplace en entier. */
    importer: (plan: Plan) => repo.upsert(ids.plan, { ...plan, ...prive }),
    setEtape: (id: string, faite: boolean) => repo.arrayToggle(ids.suivi, 'faites', id, faite, prive),
    setMois: (mois: string, valide: boolean) => repo.arrayToggle(ids.suivi, 'mois', mois, valide, prive),
  }
}
