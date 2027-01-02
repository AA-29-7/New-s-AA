import { Navigate, Route, Routes } from 'react-router-dom'
import { ListsScreen } from './screens/Lists'
import { TitleScreen } from './screens/Title'
import { WheelScreen } from './screens/Wheel'
import './bobine.css'

export { useBobineSummary } from './store'

/** Module Bobine de film, monté sur /bobine/*. */
export function BobineModule() {
  return (
    <Routes>
      <Route index element={<WheelScreen />} />
      <Route path="listes" element={<ListsScreen />} />
      <Route path="titre/:kind/:id" element={<TitleScreen />} />
      <Route path="*" element={<Navigate to="/bobine" replace />} />
    </Routes>
  )
}

export const BOBINE_NAV = [
  { to: '', label: 'Roue', emoji: '🎬', color: 'coral', rotate: 6 },
  { to: 'listes', label: 'Listes', emoji: '🍿', color: 'honey', rotate: -4 },
] as const
