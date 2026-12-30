import { Navigate, Route, Routes } from 'react-router-dom'
import { isoDate } from '../../shared/lib/dates'
import { usePerson } from '../../shared/person'
import { doneOn, todayHabits } from './logic'
import { HabitsPage } from './screens/HabitsPage'
import { HabitsProvider, useHabitsData } from './store'
import './habitudes.css'

export { TodayCard as HabitsTodayCard } from './parts/TodayCard'
export { habitsSeeder } from './store'

/** Module Habitudes, monté sur /habitudes/*. */
export function HabitsModule() {
  return (
    <HabitsProvider>
      <Routes>
        <Route index element={<HabitsPage tab="today" />} />
        <Route path="scores" element={<HabitsPage tab="scores" />} />
        <Route path="objectifs" element={<HabitsPage tab="goals" />} />
        <Route path="*" element={<Navigate to="/habitudes" replace />} />
      </Routes>
    </HabitsProvider>
  )
}

/** Onglets du module : barre du bas (mobile) et barre latérale (bureau). */
export const HABITS_NAV = [
  { to: '', label: 'Aujourd’hui', emoji: '💪', color: 'sage', rotate: -6 },
  { to: 'scores', label: 'Scores', emoji: '🏆', color: 'honey', rotate: 4 },
  { to: 'objectifs', label: 'Objectifs', emoji: '🎯', color: 'coral', rotate: -3 },
] as const

/** Texte de la carte du module sur l'accueil (« Tout » sur mobile). */
export function useHabitsSummary() {
  const { me } = usePerson()
  const store = useHabitsData()
  const day = isoDate(store.today)
  const mine = todayHabits(store.habits, store.history, me, day, store.today)
  const done = mine.filter((h) => doneOn(h, store.history[h.id] ?? {}, day, me)).length
  return { title: `${done} / ${mine.length}`, note: 'faites aujourd’hui' }
}
