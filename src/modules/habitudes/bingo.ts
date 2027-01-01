import { isoDate } from '../../shared/lib/dates'
import { PERSONS, type Person } from '../../shared/people'

/**
 * Bingo du mois : une grille 3 × 3 commune, chacun coche ses cases.
 * Règles pures, testées dans tests/unit/bingo.test.ts.
 */
export const FIRST_MONTH = '2027-01'
/** Nombre de jours, en fin de mois, pendant lesquels on prépare la grille suivante. */
export const PREPARE_DAYS = 5

export interface Cell {
  emoji: string
  text: string
}

/** Cases proposées, modifiables à deux tant que personne ne les a cochées. */
export const DEFAULT_CELLS: Cell[] = [
  { emoji: '🏃', text: 'Courir 3 fois en une semaine' },
  { emoji: '📖', text: 'Finir un livre' },
  { emoji: '🍳', text: 'Cuisiner un plat nouveau' },
  { emoji: '📵', text: 'Une soirée sans écran' },
  { emoji: '💧', text: '7 jours d’eau bien bue' },
  { emoji: '🚶', text: 'Une longue balade' },
  { emoji: '🧹', text: 'Ranger un coin oublié' },
  { emoji: '☎️', text: 'Appeler un proche' },
  { emoji: '😴', text: 'Au lit avant 23 h, 5 soirs' },
]

/** Case → date où elle a été cochée ; '' = décochée ; '-date' = décochée, date gardée. */
export type Done = Record<string, string>

export const isDone = (value: string | undefined) => !!value && !value.startsWith('-')

/**
 * Coche ou décoche. Décochée un autre jour, la date est gardée : une fausse manœuvre
 * ne doit pas changer le gagnant. Décochée le jour même, c'était une erreur : on oublie.
 */
export function toggleCell(value: string | undefined, today: string): string {
  if (isDone(value)) return value === today ? '' : `-${value}`
  return value ? value.slice(1) : today
}

export interface BingoView {
  /** Mois affiché, 'YYYY-MM'. */
  month: string
  /** Pas encore commencé : on ne fait que préparer. */
  soon: boolean
  /** Mois suivant, quand il est temps de préparer sa grille. */
  next: string | null
}

export function bingoView(today: Date): BingoView {
  const now = isoDate(today).slice(0, 7)
  if (now < FIRST_MONTH) return { month: FIRST_MONTH, soon: true, next: null }
  const following = isoDate(new Date(today.getFullYear(), today.getMonth() + 1, 1)).slice(0, 7)
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  return { month: now, soon: false, next: today.getDate() > lastDay - PREPARE_DAYS ? following : null }
}

/** Cases d'un mois : les propositions, puis les changements de chaque mois jusqu'à celui-ci. */
export function cellsFor(month: string, grids: { month: string; cells?: Record<string, Cell> }[]): Cell[] {
  const past = grids.filter((g) => g.month <= month).sort((a, b) => a.month.localeCompare(b.month))
  return DEFAULT_CELLS.map((c, i) => past.reduce((cell, g) => g.cells?.[i] ?? cell, c))
}

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

const completed = (done: Done) => LINES.filter((line) => line.every((i) => isDone(done[i])))

export const lineCount = (done: Done) => completed(done).length

/** Date à laquelle la première ligne a été complétée. */
export function winDate(done: Done): string | null {
  const dates = completed(done).map((line) => line.map((i) => done[i]).sort()[2])
  return dates.sort()[0] ?? null
}

/** Qui a complété une ligne en premier (les deux si c'est le même jour). */
export function winners(byPerson: Record<Person, Done>): Person[] {
  const dates = PERSONS.map((p) => ({ p, d: winDate(byPerson[p]) })).filter((x): x is { p: Person; d: string } => !!x.d)
  const first = dates.map((x) => x.d).sort()[0]
  return dates.filter((x) => x.d === first).map((x) => x.p)
}
