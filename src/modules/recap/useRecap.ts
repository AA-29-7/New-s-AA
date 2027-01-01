import { useMemo } from 'react'
import { useCollection, usePeople } from '../../lib/data'
import { useToday } from '../../shared/lib/useToday'
import { usePerson } from '../../shared/person'
import { useQuests } from '../../shared/quest/useQuests'
import { totalOf } from '../carnet/logic'
import { toTrip, type ExpenseDoc, type TripDoc } from '../carnet/docs'
import { useHabitsData } from '../habitudes/store'
import type { Meal, Recipe } from '../menu/types'
import type { BaseDoc } from '../../lib/data'
import { buildCards, type Card } from './cards'
import type { BingoSheet } from './games'
import type { Period } from './period'

type BingoDoc = BaseDoc & Omit<BingoSheet, 'person'>

/** Tout ce que le récap lit, en lecture seule. Le Journal n'en fait pas partie. */
export function useRecap(period: Period): { loading: boolean; error: boolean; cards: Card[] } {
  const { me } = usePerson()
  const { people } = usePeople()
  const today = useToday()
  const habits = useHabitsData()
  const quests = useQuests()
  const trips = useCollection<TripDoc>('trips')
  const expenses = useCollection<ExpenseDoc>('tripExpenses')
  const meals = useCollection<Meal>('menuMeals')
  const recipes = useCollection<Recipe>('menuRecipes')
  const bingos = useCollection<BingoDoc>('habitBingos')
  // `useHabitsData` et `useQuests` ne disent pas leurs échecs : on les relit ici.
  const watched = [useCollection('habits'), useCollection('habitChecks'), useCollection('quests'), trips, expenses, meals, recipes, bingos]

  const loading = habits.loading || quests.loading || watched.some((c) => c.loading)
  const error = watched.some((c) => c.error)

  const cards = useMemo(() => {
    if (loading) return []
    const byTrip = new Map<string, ExpenseDoc[]>()
    for (const e of expenses.docs) byTrip.set(e.tripId, [...(byTrip.get(e.tripId) ?? []), e])
    return buildCards(
      {
        habits: habits.allHabits,
        history: habits.history,
        trips: trips.docs.map(toTrip),
        // `totalOf` ne lit que les montants.
        expensesOf: (t) => (byTrip.get(t.id) ?? []) as unknown as Parameters<typeof totalOf>[0],
        meals: meals.docs,
        recipes: recipes.docs,
        quests: quests.book,
        bingos: bingos.docs.map((d) => ({ month: d.month, cells: d.cells, done: d.done, person: d.ownerId ? (people[d.ownerId] ?? null) : null })),
      },
      me,
      period,
      today,
    )
  }, [loading, habits.allHabits, habits.history, trips.docs, expenses.docs, meals.docs, recipes.docs, quests.book, bingos.docs, people, me, period.key, today])

  return { loading, error, cards }
}
