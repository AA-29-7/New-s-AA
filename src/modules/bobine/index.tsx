import { Navigate, Route, Routes } from 'react-router-dom'
import { ComingSoon } from '../../shared/ui'
import { WheelScreen } from './screens/Wheel'
import './bobine.css'

export { useBobineSummary } from './store'

const soon = (title: string) => <ComingSoon emoji="🎬" color="coral" title={title} />

/** Module Bobine de film, monté sur /bobine/*. */
export function BobineModule() {
  return (
    <Routes>
      <Route index element={<WheelScreen />} />
      <Route path="listes" element={soon('Listes')} />
      <Route path="titre/:kind/:id" element={soon('Fiche')} />
      <Route path="*" element={<Navigate to="/bobine" replace />} />
    </Routes>
  )
}

export const BOBINE_NAV = [
  { to: '', label: 'Roue', emoji: '🎬', color: 'coral', rotate: 6 },
  { to: 'listes', label: 'Listes', emoji: '🍿', color: 'honey', rotate: -4 },
] as const
