/**
 * Import automatique des offres de Discover : quoi ajouter, quoi retirer. Pur.
 * Chargé aussi par Node sans compilation (scripts/import-offers.mjs) : import avec extension.
 */
import { parseOffers, safeUrl } from './offers.ts'

export const KEEP_MS = 9 * 24 * 60 * 60 * 1000

export type StoredOffer = { id: string; n: number; destination: string; auto?: boolean; foundAt?: number }
export type NewOffer = Record<string, unknown> & { n: number; destination: string; auto: true; foundAt: number }

const key = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

/** Une tâche automatique n'affiche jamais un prix qu'on ne peut pas vérifier. */
function withoutUnsourcedPrices(answer: string): string {
  try {
    const rows = JSON.parse(answer.slice(answer.indexOf('['), answer.lastIndexOf(']') + 1)) as Record<string, unknown>[]
    return JSON.stringify(rows.map((r) => (!r || safeUrl(r.link) ? r : { ...r, price: null, type: 'Idée', per: '', reading: '' })))
  } catch {
    return answer // illisible : parseOffers le dira
  }
}

/** `kept` : offres enregistrées ou écartées par l'une des deux personnes, jamais retirées. */
export function planImport(answer: string, existing: StoredOffer[], kept: number[], now: number): { add: NewOffer[]; remove: string[] } {
  const { offers } = parseOffers(withoutUnsourcedPrices(answer), now)
  if (!offers.length) throw new Error('Aucune offre lisible : rien n’est modifié.')

  const expired = (o: StoredOffer) => !!o.auto && (o.foundAt ?? 0) < now - KEEP_MS && !kept.includes(o.n)
  const present = new Set(existing.filter((o) => !expired(o)).map((o) => key(o.destination)))
  const add: NewOffer[] = []
  for (const { id: _id, coord, ...offer } of offers) {
    if (present.has(key(offer.destination))) continue
    present.add(key(offer.destination))
    const fields = { ...offer, ...(coord ? { lon: coord[0], lat: coord[1] } : {}) }
    add.push({
      ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)),
      destination: offer.destination,
      n: now + add.length,
      auto: true,
      foundAt: now,
    })
  }
  return { add, remove: existing.filter(expired).map((o) => o.id) }
}
