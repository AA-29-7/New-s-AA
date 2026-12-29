import { isoDate } from '../../shared/lib/dates'
import { usePerson } from '../../shared/person'
import { doneOn, todayHabits } from './logic'
import { HabitsPage } from './screens/HabitsPage'
import { HabitsProvider, useHabitsData } from './store'
import './habitudes.css'

export { TodayCard as HabitsTodayCard } from './parts/TodayCard'
export { habitsSeeder } from './store'

/** Module Habitudes, monté sur /habitudes. */
export function HabitsModule() {
  return (
    <HabitsProvider>
      <HabitsPage />
    </HabitsProvider>
  )
}

/** Texte de la carte du module sur l'accueil (« Tout » sur mobile). */
export function useHabitsSummary() {
  const { me } = usePerson()
  const store = useHabitsData()
  const day = isoDate(store.today)
  const mine = todayHabits(store.habits, store.history, me, day, store.today)
  const done = mine.filter((h) => doneOn(h, store.history[h.id] ?? {}, day, me)).length
  return { title: `${done} / ${mine.length}`, note: 'faites aujourd’hui' }
}
