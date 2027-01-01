/** Repère les voyages de démonstration semés autrefois dans la base, pour pouvoir les effacer. Pur. */
import { ROME_EXPENSES, ROME_NOTEBOOK, TRIPS, blankPrep, lisbonPrep } from './data/demo'
import type { Expense, PrepTrip, Trip } from './types'

/** Identifiant, nom et date de départ d'origine : un voyage retouché sur ces points n'est plus considéré comme fictif. */
export const demoTrips = <T extends Pick<Trip, 'id' | 'name' | 'start'>>(trips: T[]) =>
  trips.filter((t) => TRIPS.some((d) => d.id === t.id && d.name === t.name && d.start === t.start))

/** Ce qu'une personne remplit dans une préparation ; indépendant de l'ordre des champs en base. */
const prepPrint = (p: PrepTrip) =>
  JSON.stringify([
    p.ideal,
    p.limit,
    p.about ? Object.values(p.about).some(Boolean) : false,
    p.steps.map((s) => [s.id, s.status, s.selected, s.proposals.map((lines) => lines.map((l) => [l.k, l.v])), Object.entries(s.budget ?? {}).filter(([, v]) => v).sort()]),
    (['alex', 'antoine', 'commun'] as const).map((who) => p.pack[who].map((i) => [i.label, i.done])),
    p.activities.map((a) => [a.name, a.status, a.day]),
  ])

/**
 * Vrai si quelqu'un a ajouté ou changé quelque chose à ce voyage fictif : réglages, préparation,
 * dépense, photo ou page écrite. Dans le doute, on garde.
 */
export function hasOwnContent(
  trip: Trip,
  expenses: Pick<Expense, 'id' | 'label' | 'amount' | 'who' | 'cat'>[],
  notes: { index?: number; text?: string }[],
  photos: { data?: string; caption?: string }[],
  prep?: PrepTrip,
): boolean {
  const seed = TRIPS.find((d) => d.id === trip.id)
  const settings =
    !seed ||
    trip.memory !== seed.memory ||
    Object.values(trip.memories ?? {}).some(Boolean) ||
    trip.pins.length !== seed.pins.length ||
    !!(trip.cover || trip.drive || trip.currency || trip.budgetSet || trip.settled || trip.state)
  const fresh = trip.id === 'lisbonne' ? lisbonPrep() : blankPrep(trip.id, trip.name)
  const pages = trip.id === 'rome' ? ROME_NOTEBOOK.pages : []
  return (
    settings ||
    (!!prep && prepPrint(prep) !== prepPrint(fresh)) ||
    // Toute dépense hors de la liste d'origine, intacte, a été saisie ou corrigée.
    expenses.some((e) => !ROME_EXPENSES.some((d) => d.id === e.id && d.label === e.label && d.amount === e.amount && d.who === e.who && d.cat === e.cat)) ||
    notes.some((n) => !!n.text && n.text !== pages[n.index ?? -1]?.text) ||
    photos.some((p) => !!p.data || !!p.caption)
  )
}
