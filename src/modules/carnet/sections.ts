import type { Person } from '../../shared/person'
import { canPrepare, tripDay } from './logic'
import { BASE, stepPath, tripPath } from './paths'
import type { Trip } from './types'

export type Section = 'prep' | 'dep' | 'itin' | 'souv'

const PREP: { id: Section; label: string } = { id: 'prep', label: 'Préparation' }
const ALWAYS: { id: Section; label: string }[] = [
  { id: 'dep', label: 'Dépenses' },
  { id: 'itin', label: 'Itinéraire' },
  { id: 'souv', label: 'Souvenirs' },
]

export const tripSections = (prepable: boolean) => (prepable ? [PREP, ...ALWAYS] : ALWAYS)

/** La section demandée par l'adresse, sinon « Préparation » avant le départ, « Dépenses » ensuite. */
export function pickSection(asked: string | null, trip: Trip, prepable: boolean, today: Date): Section {
  const found = tripSections(prepable).find((s) => s.id === asked)
  if (found) return found.id
  return prepable && tripDay(trip, today) === null ? 'prep' : 'dep'
}

/** Où mène une ancienne adresse « /carnet/preparer/… ». `trips` est trié comme à l'écran. */
export function legacyPrepPath(o: {
  tripId?: string
  stepId?: string
  nextId?: string
  trips: Trip[]
  preps: Record<string, unknown>
  today: Date
  me: Person
}): string {
  if (o.tripId) return o.stepId ? stepPath(o.tripId, o.stepId) : tripPath(o.tripId, 'prep')
  const ready = o.trips.filter((t) => o.preps[t.id] && canPrepare(t, o.today, o.me))
  const trip = ready.find((t) => t.id === o.nextId) ?? ready[0]
  return trip ? tripPath(trip.id, 'prep') : `${BASE}/voyages`
}
