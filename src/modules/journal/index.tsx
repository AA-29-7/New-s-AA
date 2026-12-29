import { Navigate, Route, Routes } from 'react-router-dom'
import { isoDate } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { DayScreen } from './screens/Day'
import './journal.css'

export { useJournalSummary } from './store'

/** La clé par date remonte la page à minuit : le texte en attente part sur le jour où il a été tapé. */
function Today() {
  const date = isoDate(useToday())
  return <DayScreen key={date} date={date} />
}

/** Module Journal, monté sur /journal/*. Strictement privé. */
export function JournalModule() {
  return (
    <Routes>
      <Route index element={<Today />} />
      <Route path="*" element={<Navigate to="/journal" replace />} />
    </Routes>
  )
}

export const JOURNAL_NAV = [
  { to: '', label: 'Aujourd’hui', emoji: '🌙', color: 'lavender', rotate: -3 },
] as const
