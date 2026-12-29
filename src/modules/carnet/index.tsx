import { Navigate, Route, Routes } from 'react-router-dom'
import { CarnetProvider } from './store'
import { ConfettiProvider } from './parts/bits'
import { DiscoverScreen } from './screens/DiscoverScreen'
import { HomeScreen } from './screens/HomeScreen'
import { OnsiteRedirect, OnsiteScreen } from './screens/OnsiteScreen'
import { PrepRedirect } from './screens/PrepRedirect'
import { StepScreen } from './screens/StepScreen'
import { TripScreen } from './screens/TripScreen'
import { TripsScreen } from './screens/TripsScreen'
import './carnet.css'

export { useCarnetSummary } from './store'

/** Module Carnet de voyage, monté sur /carnet/*. */
export function CarnetModule() {
  return (
    <CarnetProvider>
    <ConfettiProvider>
      <Routes>
        <Route index element={<HomeScreen />} />
        <Route path="voyages" element={<TripsScreen />} />
        <Route path="voyages/:id" element={<TripScreen />} />
        <Route path="voyages/:id/sur-place" element={<OnsiteScreen />} />
        <Route path="voyages/:tripId/preparer/:stepId" element={<StepScreen />} />
        <Route path="preparer" element={<PrepRedirect />} />
        <Route path="preparer/:tripId" element={<PrepRedirect />} />
        <Route path="preparer/:tripId/:stepId" element={<PrepRedirect />} />
        <Route path="discover" element={<DiscoverScreen />} />
        <Route path="sur-place" element={<OnsiteRedirect />} />
        <Route path="*" element={<Navigate to="/carnet" replace />} />
      </Routes>
    </ConfettiProvider>
    </CarnetProvider>
  )
}

export const CARNET_NAV = [
  { to: '', label: 'Accueil', emoji: '🌍', color: 'honey', rotate: 4 },
  { to: 'voyages', label: 'Voyages', emoji: '🧳', color: 'peach', rotate: -5 },
  { to: 'discover', label: 'Discover', emoji: '🧭', color: 'mist', rotate: -3 },
  { to: 'preparer', label: 'Préparer', emoji: '🗺️', color: 'mint', rotate: 5 },
] as const
