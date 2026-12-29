import type { Section } from './sections'

export const BASE = '/carnet'

/** La fiche d'un voyage, sur une section donnée ou sur celle par défaut. */
export const tripPath = (id: string, section?: Section) => `${BASE}/voyages/${id}${section ? `?section=${section}` : ''}`

/** Une étape de préparation d'un voyage. */
export const stepPath = (tripId: string, stepId: string) => `${BASE}/voyages/${tripId}/preparer/${stepId}`
