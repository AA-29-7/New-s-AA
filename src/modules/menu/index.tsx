import { Navigate, Route, Routes } from 'react-router-dom'
import { AddScreen } from './screens/Add'
import { RecipesScreen } from './screens/Recipes'
import { ShoppingScreen } from './screens/Shopping'
import { WeekScreen } from './screens/Week'
import './menu.css'

export { useMenuSummary } from './store'

/** Module Menu, monté sur /menu/*. */
export function MenuModule() {
  return (
    <Routes>
      <Route index element={<WeekScreen />} />
      <Route path="courses" element={<ShoppingScreen />} />
      <Route path="recettes" element={<RecipesScreen />} />
      <Route path="ajouter" element={<AddScreen />} />
      <Route path="*" element={<Navigate to="/menu" replace />} />
    </Routes>
  )
}

export const MENU_NAV = [
  { to: '', label: 'Semaine', emoji: '🍽️', color: 'mint', rotate: -4 },
  { to: 'courses', label: 'Courses', emoji: '🛒', color: 'honey', rotate: 3 },
  { to: 'recettes', label: 'Recettes', emoji: '📖', color: 'peach', rotate: -3 },
] as const
