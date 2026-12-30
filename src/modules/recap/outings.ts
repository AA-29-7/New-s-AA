import type { Owner } from '../../shared/people'
import { totalOf, tripDays } from '../carnet/logic'
import type { Expense, Trip } from '../carnet/types'
import { fold } from '../menu/logic'
import type { WithId } from '../../lib/data'
import type { Meal, Recipe } from '../menu/types'
import { until, type Period } from './period'

/** Voyages et repas d'un mois ou d'une année ; ce qui est à venir n'est pas compté. */
export interface Outing {
  trip: Trip
  days: number
}

export interface Outings {
  list: Outing[]
  days: number
  countries: string[]
  spent: number
  longest: Outing | null
}

export function outingsOf(trips: Trip[], expensesOf: (t: Trip) => Expense[], owner: Owner, period: Period, today: Date): Outings {
  const last = until(period, today)
  const list = trips
    .filter((t) => t.owner === owner && t.start && t.state !== 'annule' && t.start <= last && (t.end || t.start) >= period.from)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((trip) => {
      const end = trip.end || trip.start
      return { trip, days: tripDays({ start: trip.start > period.from ? trip.start : period.from, end: end < last ? end : last }) }
    })
  const length = ({ trip }: Outing) => tripDays({ start: trip.start, end: trip.end || trip.start })
  return {
    list,
    days: list.reduce((n, o) => n + o.days, 0),
    countries: [...new Set(list.map((o) => o.trip.country).filter(Boolean))],
    spent: list.filter((o) => o.trip.start >= period.from).reduce((n, o) => n + totalOf(expensesOf(o.trip)), 0),
    longest: [...list].sort((a, b) => length(b) - length(a))[0] ?? null,
  }
}

export function mealsOf(meals: Pick<Meal, 'date' | 'recipeId' | 'text'>[], recipes: Pick<WithId<Recipe>, 'id' | 'name'>[], period: Period, today: Date) {
  const last = until(period, today)
  const list = meals.filter((m) => m.date >= period.from && m.date <= last)
  const dishes = new Map<string, { name: string; times: number }>()
  for (const m of list) {
    const name = (recipes.find((r) => r.id === m.recipeId)?.name || m.text || '').trim()
    if (!name) continue
    const dish = dishes.get(fold(name)) ?? { name, times: 0 }
    dish.times++
    dishes.set(fold(name), dish)
  }
  const top = [...dishes.values()]
    .filter((d) => d.times >= 2)
    .sort((a, b) => b.times - a.times || a.name.localeCompare(b.name, 'fr'))
    .slice(0, 3)
  return { count: list.length, top }
}
