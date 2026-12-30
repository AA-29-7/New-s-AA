import { addDays, isoDate, parseIso } from '../../shared/lib/dates'
import { PERSONS, type Person } from '../../shared/people'
import type { DayChecks, Habit, History } from './types'

/**
 * Habitudes : règles pures (périodes, joker, séries, points, duel),
 * testées dans tests/unit/habitudes.test.ts. Rien n'est stocké : tout se
 * recalcule depuis les coches.
 */

export const JOKERS_PER_MONTH = 2
export const POINTS = 10
export const LEVEL_POINTS = 100

/** Lundi = 0 … dimanche = 6. */
export const weekday = (d: Date) => (d.getDay() + 6) % 7
export const weekStart = (d: Date) => addDays(d, -weekday(d))
export const yesterdayOf = (today: Date) => isoDate(addDays(today, -1))

/** Qui coche : le propriétaire, ou chacun pour une commune. */
export const doers = (h: Habit): Person[] => (h.owner === 'both' ? PERSONS : [h.owner])
export const canCheck = (h: Habit, p: Person) => h.owner === 'both' || h.owner === p
export const habitsOf = (habits: Habit[], p: Person) => habits.filter((h) => canCheck(h, p))

export const valueOn = (c: DayChecks, iso: string, p: Person) => c[iso]?.[p] ?? 0

/** La coche du jour suffit-elle ? (quantity : valeur >= cible.) */
export const doneOn = (h: Habit, c: DayChecks, iso: string, p: Person) =>
  valueOn(c, iso, p) >= (h.type === 'quantity' ? (h.cible ?? 1) : 1)

/** Nombre de jours cochés par `p` dans la semaine du lundi donné. */
export function weekCount(c: DayChecks, monday: Date, p: Person): number {
  let n = 0
  for (let i = 0; i < 7; i++) if (valueOn(c, isoDate(addDays(monday, i)), p) > 0) n++
  return n
}

/** Existe ce jour-là (créée, pas encore archivée). */
export const activeOn = (h: Habit, iso: string) => iso >= h.createdAt && (!h.archivedAt || iso < h.archivedAt)

/** On coche aujourd'hui ou la veille, jamais avant la création. */
export function canCheckDate(h: Habit, iso: string, today: Date): boolean {
  if (h.archivedAt) return false
  return iso >= h.createdAt && (iso === isoDate(today) || iso === yesterdayOf(today))
}

export type Status = 'success' | 'failed' | 'covered' | 'open' | 'neutral'

export interface Period {
  /** Jour, ou lundi de la semaine. */
  start: string
  end: string
  status: Status
}

/** Périodes d'une habitude (hors goal), de la création à aujourd'hui. */
export function periods(h: Habit, c: DayChecks, today: Date): Period[] {
  if (h.type === 'goal') return []
  const weekly = h.type === 'weekly'
  const todayIso = isoDate(today)
  const last = h.archivedAt && h.archivedAt < todayIso ? h.archivedAt : todayIso
  const yesterday = yesterdayOf(today)
  const jokers = new Map<string, number>()
  const out: Period[] = []
  const created = parseIso(h.createdAt)
  for (let d = weekly ? weekStart(created) : created; isoDate(d) <= last; d = addDays(d, weekly ? 7 : 1)) {
    const start = isoDate(d)
    const end = weekly ? isoDate(addDays(d, 6)) : start
    const success = doers(h).every((p) => (weekly ? weekCount(c, d, p) >= (h.cible ?? 1) : doneOn(h, c, start, p)))
    let status: Status
    if (success) status = 'success'
    // Encore rattrapable le jour de l'archivage : l'archivage a empêché de la faire.
    else if (h.archivedAt && end >= yesterdayOf(parseIso(h.archivedAt))) status = 'neutral'
    else if (end >= yesterday) status = 'open'
    // Semaine de création entamée : jamais un échec.
    else if (start < h.createdAt) status = 'neutral'
    else {
      const month = end.slice(0, 7)
      const used = jokers.get(month) ?? 0
      status = used < JOKERS_PER_MONTH ? 'covered' : 'failed'
      if (used < JOKERS_PER_MONTH) jokers.set(month, used + 1)
    }
    out.push({ start, end, status })
  }
  return out
}

/** Série en cours et record : seuls les échecs cassent, seules les réussites comptent. */
export function streaks(list: Period[]): { current: number; best: number } {
  let current = 0
  let best = 0
  for (const p of list) {
    if (p.status === 'success') current++
    else if (p.status === 'failed') current = 0
    best = Math.max(best, current)
  }
  return { current, best }
}

export const streakOf = (h: Habit, c: DayChecks, today: Date) => streaks(periods(h, c, today))

/** 0,7 + 0,7 + 0,7 doit bien donner 2,1. */
const round = (n: number) => Math.round(n * 1000) / 1000

/** Avancement d'un compteur pour une personne. */
export const progressOf = (c: DayChecks, p: Person) => round(Object.values(c).reduce((n, day) => n + (day[p] ?? 0), 0))

/**
 * Coches lues par les écrans : au compteur d'un objectif s'ajoute, pour chaque jour
 * où une habitude liée est faite, son apport. Rien n'est écrit : tout se recalcule.
 */
export function withGoalProgress(habits: Habit[], history: History): History {
  const out: History = { ...history }
  for (const h of habits) {
    if (!h.objectifId || !h.apport || h.type === 'goal') continue
    // Un objectif archivé n'avance plus, même si l'habitude liée continue.
    const end = habits.find((x) => x.id === h.objectifId)?.archivedAt
    const goal: DayChecks = { ...(out[h.objectifId] ?? {}) }
    const checks = history[h.id] ?? {}
    for (const iso of Object.keys(checks).filter((d) => !end || d < end)) {
      for (const p of doers(h)) {
        if (doneOn(h, checks, iso, p)) goal[iso] = { ...goal[iso], [p]: round((goal[iso]?.[p] ?? 0) + h.apport) }
      }
    }
    out[h.objectifId] = goal
  }
  return out
}

/** Faite à ce jour : la coche du jour, la cible de la semaine (weekly) ou du compteur (goal). */
export function doneNow(h: Habit, c: DayChecks, iso: string, p: Person): boolean {
  if (h.type === 'weekly') return weekCount(c, weekStart(parseIso(iso)), p) >= (h.cible ?? 1)
  if (h.type === 'goal') return progressOf(c, p) >= (h.cible ?? 0)
  return doneOn(h, c, iso, p)
}

/** Quarts de la cible atteints (par les deux pour une commune). */
export function quarters(h: Habit, c: DayChecks): number {
  const cible = h.cible ?? 0
  if (cible <= 0) return 0
  const low = Math.min(...doers(h).map((p) => progressOf(c, p)))
  return Math.max(0, Math.min(4, Math.floor((low * 4) / cible)))
}

export const goalReached = (h: Habit, c: DayChecks) => quarters(h, c) === 4

export function points(h: Habit, c: DayChecks, today: Date): number {
  if (h.type === 'goal') return POINTS * quarters(h, c)
  return POINTS * periods(h, c, today).filter((p) => p.status === 'success').length
}

export const teamScore = (habits: Habit[], history: History, today: Date) =>
  habits.filter((h) => h.owner === 'both').reduce((n, h) => n + points(h, history[h.id] ?? {}, today), 0)

export const teamLevel = (score: number) => 1 + Math.floor(score / LEVEL_POINTS)

/** Duel de la semaine : habitudes perso, périodes terminées ou déjà réussies. */
export function duelScore(habits: Habit[], history: History, p: Person, today: Date): { done: number; total: number } {
  const monday = isoDate(weekStart(today))
  let done = 0
  let total = 0
  for (const h of habits.filter((x) => x.owner === p && x.type !== 'goal')) {
    for (const period of periods(h, history[h.id] ?? {}, today)) {
      if (period.start < monday || period.status === 'open' || period.status === 'neutral') continue
      total++
      if (period.status === 'success') done++
    }
  }
  return { done, total }
}

/** Habitudes à montrer pour un jour : les miennes et les communes, sans les objectifs. */
export function todayHabits(habits: Habit[], history: History, p: Person, iso: string, today: Date): Habit[] {
  return habitsOf(habits, p).filter((h) => {
    if (h.type === 'goal' || h.archivedAt || iso < h.createdAt || iso > isoDate(today)) return false
    if (h.type !== 'weekly') return true
    const c = history[h.id] ?? {}
    return doneOn(h, c, iso, p) || weekCount(c, weekStart(parseIso(iso)), p) < (h.cible ?? 1)
  })
}

/* ---------- Calendrier et récaps : habitudes daily et quantity ---------- */

const daily = (h: Habit) => h.type === 'daily' || h.type === 'quantity'

/** Part (0 à 1) faite par `p` un jour donné ; null si rien n'était attendu. */
export function ratioOn(habits: Habit[], history: History, p: Person, d: Date): number | null {
  const iso = isoDate(d)
  const mine = habitsOf(habits, p).filter((h) => daily(h) && activeOn(h, iso))
  if (mine.length === 0) return null
  return mine.filter((h) => doneOn(h, history[h.id] ?? {}, iso, p)).length / mine.length
}

/** Niveau de calendrier : 0 rien, 1 un peu, 2 presque, 3 tout fait. */
export function level(ratio: number | null): 0 | 1 | 2 | 3 {
  if (ratio == null || ratio === 0) return 0
  if (ratio >= 1) return 3
  return ratio >= 0.6 ? 2 : 1
}

function daysRange(from: Date, to: Date): Date[] {
  const out: Date[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

const ratios = (habits: Habit[], history: History, p: Person, from: Date, to: Date) =>
  daysRange(from, to)
    .map((d) => ratioOn(habits, history, p, d))
    .filter((x): x is number => x != null)

export function regularity(habits: Habit[], history: History, p: Person, from: Date, to: Date): number {
  const r = ratios(habits, history, p, from, to)
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0
}

export const perfectDays = (habits: Habit[], history: History, p: Person, from: Date, to: Date) =>
  ratios(habits, history, p, from, to).filter((r) => r === 1).length

export function perfectRun(habits: Habit[], history: History, p: Person, from: Date, to: Date): number {
  let best = 0
  let run = 0
  for (const r of ratios(habits, history, p, from, to)) {
    run = r === 1 ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/** Part des jours où une habitude quotidienne a été faite ; null si aucun jour actif. */
export function habitRate(h: Habit, history: History, p: Person, from: Date, to: Date): number | null {
  const days = daysRange(from, to).map((d) => isoDate(d)).filter((iso) => activeOn(h, iso))
  if (!daily(h) || days.length === 0) return null
  return days.filter((iso) => doneOn(h, history[h.id] ?? {}, iso, p)).length / days.length
}

/** « Encore n à cocher » → « Plus qu'une habitude » → « Journée bouclée, bravo ». */
export function headline(left: number): string {
  if (left <= 0) return 'Journée bouclée, bravo'
  if (left === 1) return 'Plus qu’une habitude'
  return `Encore ${left} à cocher`
}

export const monthStartOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)
