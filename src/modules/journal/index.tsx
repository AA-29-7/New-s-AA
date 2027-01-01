import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { isoDate } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { dayFromParam, shownDate } from './logic'
import { CalendarScreen } from './screens/Calendar'
import { DayScreen } from './screens/Day'
import './journal.css'

export { useJournalSummary } from './store'

const writing = () => document.activeElement instanceof HTMLTextAreaElement

/**
 * La clé par date remonte la page au changement de jour : le texte en attente part sur le jour où il a
 * été tapé. Tant qu'un champ a le curseur, on reste sur ce jour.
 */
function Today() {
  const today = isoDate(useToday())
  const [date, setDate] = useState(today)
  useEffect(() => {
    const move = () => setDate((d) => shownDate(d, today, writing()))
    // Après la perte du curseur, le temps qu'il arrive éventuellement dans l'autre champ.
    const later = () => window.setTimeout(move, 0)
    move()
    document.addEventListener('focusout', later)
    return () => document.removeEventListener('focusout', later)
  }, [today])
  return <DayScreen key={date} date={date} />
}

function PastDay() {
  const date = dayFromParam(useParams().date, isoDate(useToday()))
  if (!date) return <Navigate to="/journal" replace />
  return <DayScreen key={date} date={date} back={{ to: '/journal/calendrier', label: 'Calendrier' }} />
}

/** Module Journal, monté sur /journal/*. Strictement privé. */
export function JournalModule() {
  return (
    <Routes>
      <Route index element={<Today />} />
      <Route path="calendrier" element={<CalendarScreen />} />
      <Route path="jour/:date" element={<PastDay />} />
      <Route path="*" element={<Navigate to="/journal" replace />} />
    </Routes>
  )
}

export const JOURNAL_NAV = [
  { to: '', label: 'Aujourd’hui', emoji: '🌙', color: 'lavender', rotate: -3 },
  { to: 'calendrier', label: 'Calendrier', emoji: '🗓️', color: 'mist', rotate: 3 },
] as const
