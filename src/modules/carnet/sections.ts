import { tripDay } from './logic'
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
