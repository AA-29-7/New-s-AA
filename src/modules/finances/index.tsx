import { Navigate, Route, Routes } from 'react-router-dom'
import { AFaireScreen } from './screens/AFaire'
import { ArgentScreen } from './screens/Argent'
import { ImmobilierScreen } from './screens/Immobilier'
import { ReperesScreen } from './screens/Reperes'
import './finances.css'

/** Module « Mes finances », monté sur /finances/* pour la seule personne autorisée. */
export function FinancesModule() {
  return (
    <Routes>
      <Route index element={<AFaireScreen />} />
      <Route path="argent" element={<ArgentScreen />} />
      <Route path="immobilier" element={<ImmobilierScreen />} />
      <Route path="reperes" element={<ReperesScreen />} />
      <Route path="*" element={<Navigate to="/finances" replace />} />
    </Routes>
  )
}

export const FINANCES_NAV = [
  { to: '', label: 'À faire', emoji: '✅', color: 'sage', rotate: -3 },
  { to: 'argent', label: 'Mon argent', emoji: '💶', color: 'honey', rotate: 3 },
  { to: 'immobilier', label: 'Immobilier', emoji: '🏠', color: 'peach', rotate: -4 },
  { to: 'reperes', label: 'Repères', emoji: '🧭', color: 'mist', rotate: 4 },
] as const
