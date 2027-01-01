import { Navigate, Route, Routes } from 'react-router-dom'
import { RecapEntry, RecapPage } from '../modules/recap'
import { DecoPage } from '../shared/deco/DecoPage'
import { DecoSync } from '../shared/deco/DecoSync'
import { AppShell } from '../shared/components/AppShell'
import { Home } from '../shared/components/Home'
import { QuestsPage } from '../shared/quest/QuestsPage'
import { usePerson } from '../shared/person'
import { DemoSeed } from '../shared/seed/DemoSeed'
import { questSeeder } from '../shared/quest/useQuests'
import { modules } from './modules'
import { TodoCard } from './TodoCard'

/** Semis de démonstration : la quête (partagée) et ceux des modules. */
const seeders = [questSeeder, ...modules.flatMap((m) => (m.seeder ? [m.seeder] : []))]

export function App() {
  const { me } = usePerson()
  // Un module réservé n'a ni carte, ni menu, ni adresse pour l'autre.
  const mine = modules.filter((m) => !m.only || m.only === me)
  return (
    <>
    <DemoSeed seeders={seeders} />
    <DecoSync />
    <Routes>
      <Route element={<AppShell modules={mine} />}>
        <Route index element={<Home modules={mine} extra={<RecapEntry />} todo={<TodoCard />} />} />
        <Route path="deco" element={<DecoPage />} />
        <Route path="quetes" element={<QuestsPage />} />
        <Route path="recap/:period" element={<RecapPage />} />
        {mine.map(({ id, component: Page }) => (
          <Route key={id} path={`${id}/*`} element={<Page />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </>
  )
}
