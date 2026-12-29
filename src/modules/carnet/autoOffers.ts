/**
 * Import automatique des offres de Discover : quoi ajouter, quoi retirer. Pur.
 * Chargé aussi par Node sans compilation (scripts/import-offers.mjs) : import avec extension.
 */
import { parseOffers, safeUrl } from './offers.ts'

export const KEEP_MS = 9 * 24 * 60 * 60 * 1000

const MAX_ADDED = 10
const NUMERIC = ['price', 'hours', 'temp', 'nights', 'lon', 'lat']

export type StoredOffer = { id: string; n: number; destination: string; auto?: boolean; foundAt?: number; hidden?: boolean }
export type NewOffer = Record<string, unknown> & { n: number; destination: string; auto: true; foundAt: number }

const key = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

/**
 * Nombres écrits entre guillemets relus ; jamais de prix invérifiable ou illisible.
 * `when` est vidé : « Ce week-end » serait faux dès la semaine suivante.
 */
function cleanRows(answer: string): string {
  try {
    const rows = JSON.parse(answer.slice(answer.indexOf('['), answer.lastIndexOf(']') + 1)) as Record<string, unknown>[]
    return JSON.stringify(
      rows.map((raw) => {
        if (!raw) return raw
        const r = { ...raw }
        for (const k of NUMERIC) {
          const v = r[k]
          if (typeof v === 'string' && v.trim() && Number.isFinite(Number(v))) r[k] = Number(v)
        }
        r.when = []
        return safeUrl(r.link) && typeof r.price === 'number' ? r : { ...r, price: null, type: 'Idée', per: '', reading: '' }
      }),
    )
  } catch {
    return answer // illisible : parseOffers le dira
  }
}

/**
 * Après 9 jours, une offre automatique est retirée. Enregistrée par l'un des deux : elle reste.
 * Écartée : masquée pour tous, mais gardée pour que la destination ne revienne pas.
 */
export function planImport(
  answer: string,
  existing: StoredOffer[],
  prefs: { saved: number[]; dismissed: number[] },
  now: number,
  /** Date de la liste : relue chaque jour, une liste périmée ne doit pas faire revenir ses offres. */
  listedAt = now,
): { add: NewOffer[]; remove: string[]; hide: string[] } {
  const { offers } = parseOffers(cleanRows(answer), now)
  if (!offers.length) throw new Error('Aucune offre lisible : rien n’est modifié.')

  const expired = existing.filter((o) => o.auto && (o.foundAt ?? 0) < now - KEEP_MS && !prefs.saved.includes(o.n))
  const remove = expired.filter((o) => !prefs.dismissed.includes(o.n)).map((o) => o.id)
  const hide = expired.filter((o) => prefs.dismissed.includes(o.n) && !o.hidden).map((o) => o.id)
  const present = new Set(existing.filter((o) => !remove.includes(o.id)).map((o) => key(o.destination ?? '')))
  const add: NewOffer[] = []
  const fresh = listedAt >= now - KEEP_MS ? offers.slice(0, MAX_ADDED) : []
  for (const { id: _id, coord, ...offer } of fresh) {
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
  return { add, remove, hide }
}
