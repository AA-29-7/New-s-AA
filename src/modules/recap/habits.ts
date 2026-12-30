import { isoDate } from '../../shared/lib/dates'
import type { Person } from '../../shared/people'
import { POINTS, periods, progressOf, quarters, streaks, type Period as HabitPeriod } from '../habitudes/logic'
import type { DayChecks, Habit, History } from '../habitudes/types'
import { parsePeriod, type Period } from './period'

/**
 * Habitudes d'un mois ou d'une année, avec les règles du module Habitudes.
 * `history` est celui des écrans (compteurs d'objectifs déjà complétés).
 */
export interface Kept {
  nom: string
  emoji: string
  rate: number
}

export interface TeamHabits {
  done: number
  counted: number
  rate: number | null
  points: number
}

export interface PersonHabits extends TeamHabits {
  /** Plus longue série : en jours, ou en semaines pour une habitude hebdomadaire. */
  bestRun: { length: number; weekly: boolean } | null
  best: Kept | null
  worst: Kept | null
  goals: { nom: string; emoji: string; added: number; unite: string }[]
}

const only = (c: DayChecks, keep: (iso: string) => boolean): DayChecks => Object.fromEntries(Object.entries(c).filter(([iso]) => keep(iso)))

/** Périodes jugées (réussie, ratée ou joker) dont la fin tombe dans l'intervalle. */
const judged = (h: Habit, c: DayChecks, p: Period, today: Date): HabitPeriod[] =>
  periods(h, c, today).filter((x) => x.end >= p.from && x.end <= p.to && (x.status === 'success' || x.status === 'failed' || x.status === 'covered'))

const gained = (h: Habit, c: DayChecks, p: Period) =>
  // Un compteur corrigé plus tard ne retire pas de points au récap.
  POINTS * Math.max(0, quarters(h, only(c, (iso) => iso <= p.to)) - quarters(h, only(c, (iso) => iso < p.from)))

function tally(habits: Habit[], history: History, period: Period, today: Date) {
  const rows = habits
    .filter((h) => h.type !== 'goal')
    .map((h) => {
      const list = judged(h, history[h.id] ?? {}, period, today)
      return { h, list, done: list.filter((x) => x.status === 'success').length }
    })
    .filter((r) => r.list.length > 0)
  const done = rows.reduce((n, r) => n + r.done, 0)
  const counted = rows.reduce((n, r) => n + r.list.length, 0)
  const fromGoals = habits.filter((h) => h.type === 'goal').reduce((n, h) => n + gained(h, history[h.id] ?? {}, period), 0)
  return { rows, total: { done, counted, rate: counted ? done / counted : null, points: POINTS * done + fromGoals } }
}

export function personHabits(habits: Habit[], history: History, p: Person, period: Period, today: Date): PersonHabits {
  const mine = habits.filter((h) => h.owner === p)
  const { rows, total } = tally(mine, history, period, today)
  const ranked = rows
    .map((r) => ({ nom: r.h.nom, emoji: r.h.emoji, rate: r.done / r.list.length, done: r.done }))
    .sort((a, b) => b.rate - a.rate || b.done - a.done || a.nom.localeCompare(b.nom, 'fr'))
  const kept = ({ nom, emoji, rate }: Kept): Kept => ({ nom, emoji, rate })
  const last = ranked.at(-1)
  // Comme l'onglet Scores : une semaine réussie vaut sept jours.
  const run = rows
    .map((r) => ({ length: streaks(r.list).best, weekly: r.h.type === 'weekly' }))
    .filter((r) => r.length > 0)
    .sort((a, b) => b.length * (b.weekly ? 7 : 1) - a.length * (a.weekly ? 7 : 1))[0]
  const top = ranked[0] && ranked[0].rate > 0 ? ranked[0] : null
  return {
    ...total,
    bestRun: run ?? null,
    best: top ? kept(top) : null,
    worst: top && last && last.rate < top.rate ? kept(last) : null,
    goals: mine
      .filter((h) => h.type === 'goal')
      .map((h) => {
        const added = progressOf(only(history[h.id] ?? {}, (iso) => iso >= period.from && iso <= period.to), p)
        return { nom: h.nom, emoji: h.emoji, added, unite: h.unite ?? '' }
      })
      .filter((g) => g.added > 0),
  }
}

export const teamHabits = (habits: Habit[], history: History, period: Period, today: Date): TeamHabits =>
  tally(habits.filter((h) => h.owner === 'both'), history, period, today).total

export function duel(rates: Record<Person, number | null>): Person | 'tie' | null {
  const { alex, antoine } = rates
  if (alex == null || antoine == null) return null
  return alex === antoine ? 'tie' : alex > antoine ? 'alex' : 'antoine'
}

/** Mois commencés d'une période, même sans récap à eux : l'année les compte tous. */
export function monthsOf(period: Period, today: Date): Period[] {
  if (period.kind === 'month') return [period]
  return Array.from({ length: 12 }, (_, i) => parsePeriod(`${period.key}-${String(i + 1).padStart(2, '0')}`)!).filter((m) => m.from <= isoDate(today))
}
