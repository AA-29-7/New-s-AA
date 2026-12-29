/** Repère les voyages de démonstration semés autrefois dans la base, pour pouvoir les effacer. Pur. */
import { ROME_NOTEBOOK, TRIPS } from './data/demo'
import type { Trip } from './types'

/** Identifiant, nom et date de départ d'origine : un voyage retouché sur ces points n'est plus considéré comme fictif. */
export const demoTrips = <T extends Pick<Trip, 'id' | 'name' | 'start'>>(trips: T[]) =>
  trips.filter((t) => TRIPS.some((d) => d.id === t.id && d.name === t.name && d.start === t.start))

/** Vrai si quelqu'un a ajouté quelque chose à ce voyage fictif (dépense, photo, page écrite). */
export function hasOwnContent(
  tripId: string,
  expenseIds: string[],
  notes: { index?: number; text?: string }[],
  photos: { data?: string }[],
): boolean {
  const seeded = new RegExp(`^${tripId}-(gen)?\\d+$`)
  const pages = tripId === 'rome' ? ROME_NOTEBOOK.pages : []
  return (
    expenseIds.some((id) => !seeded.test(id)) ||
    notes.some((n) => !!n.text && n.text !== pages[n.index ?? -1]?.text) ||
    photos.some((p) => !!p.data)
  )
}
