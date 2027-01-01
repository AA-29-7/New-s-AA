import { addDays, daysInMonth, isoDate, monthYear, parseIso } from '../../shared/lib/dates'

/** Un mois ou une année à raconter. Fonctions pures, testées dans tests/unit/recap.test.ts. */
export interface Period {
  /** 'AAAA-MM' ou 'AAAA' : aussi la fin de l'adresse. */
  key: string
  kind: 'month' | 'year'
  from: string
  to: string
}

const FIRST = { month: '2026-12', year: '2026' }

export function parsePeriod(key: string): Period | null {
  if (/^\d{4}$/.test(key)) return { key, kind: 'year', from: `${key}-01-01`, to: `${key}-12-31` }
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key)
  if (!m) return null
  const last = daysInMonth(Number(m[1]), Number(m[2]) - 1)
  return { key, kind: 'month', from: `${key}-01`, to: `${key}-${last}` }
}

export const available = (p: Period, today: Date) => p.from <= isoDate(today) && p.key >= FIRST[p.kind]

export function shift(p: Period, delta: number): Period {
  if (p.kind === 'year') return parsePeriod(String(Number(p.key) + delta))!
  const d = parseIso(p.from)
  return parsePeriod(isoDate(new Date(d.getFullYear(), d.getMonth() + delta, 1)).slice(0, 7))!
}

/** L'année d'un mois, ou le dernier mois d'une année. */
export function related(p: Period, today: Date): Period | null {
  if (p.kind === 'month') {
    const year = parsePeriod(p.key.slice(0, 4))!
    return available(year, today) ? year : null
  }
  const month = parsePeriod(until(p, today).slice(0, 7))!
  return available(month, today) ? month : null
}

/**
 * Déjà vu : la carte quitte l'accueil. Vu avant la fin de la période, il y revient
 * une fois celle-ci terminée, pour le récap complet.
 */
export const putAway = (p: Period, seenOn: string | undefined, today: Date) => !!seenOn && (seenOn > p.to || isoDate(today) <= p.to)

/** Le dernier mois terminé, sinon le mois en cours : le récap ouvert depuis le profil. */
export function latest(today: Date): Period | null {
  const current = parsePeriod(isoDate(today).slice(0, 7))!
  return [shift(current, -1), current].find((p) => available(p, today)) ?? null
}

export function until(p: Period, today: Date): string {
  const now = isoDate(today)
  return now < p.to ? now : p.to
}

/** Récaps proposés sur l'accueil : des 3 derniers jours au 7 suivant ; l'année du 29 décembre au 7 janvier. */
export function entriesFor(today: Date): Period[] {
  // Dans 3 jours on a changé de mois : on est dans les 3 derniers.
  const ending = addDays(today, 3).getMonth() !== today.getMonth()
  const starting = today.getDate() <= 7
  if (!ending && !starting) return []
  const ref = ending ? today : new Date(today.getFullYear(), today.getMonth() - 1, 1)
  const month = parsePeriod(isoDate(ref).slice(0, 7))!
  const keys = [month, ...(month.key.endsWith('-12') ? [parsePeriod(month.key.slice(0, 4))!] : [])]
  return keys.filter((p) => available(p, today))
}

export const label = (p: Period) => (p.kind === 'year' ? `L’année ${p.key}` : monthYear(parseIso(p.from)))
