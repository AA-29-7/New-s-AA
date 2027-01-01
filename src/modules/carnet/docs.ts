import { pinsFromDocs, pinToDoc } from './steps'
import type { BaseDoc, DeepPartial, WithId } from '../../lib/data'
import type { Owner, Person } from '../../shared/person'
import { STEP_ORDER } from './data/demo'
import type { Activity, Expense, Offer, PackItem, Payer, Photo, PlaceExtra, Prefs, PrepTrip, Step, StepLine, Trip } from './types'

/** Documents Firestore du Carnet et conversions pures (testées dans tests/unit/carnet.test.ts). */
/** Firestore refuse les tableaux de tableaux : repères et propositions sont stockés comme objets. */
export type PinDoc = { label: string; lon: number; lat: number } & PlaceExtra
export type StepDoc = Omit<Step, 'proposals'> & { proposals: { lines: StepLine[] }[] }
export type TripDoc = Omit<Trip, 'id' | 'pins'> & BaseDoc & { pins: PinDoc[] }
export type ExpenseDoc = Omit<Expense, 'id' | 'pending'> & BaseDoc & { tripId: string }
export type PhotoDoc = BaseDoc & { tripId: string; at: number; data?: string; color?: Photo['color']; caption?: string; place?: string | null }
/** `tripNotes` : `<tripId>_mode` (format du carnet) et `<tripId>_<NNN>` (une page). */
export type NoteDoc = BaseDoc & { tripId: string; mode?: 'free' | 'daily'; index?: number; day?: number; title?: string; text?: string; author?: Person; photos?: string[] }
export type PrepDoc = BaseDoc & {
  name: string
  ideal: number
  limit: number
  at: number
  steps: Partial<Record<Step['id'], StepDoc>>
  pack: Record<Payer, PackItem[]>
  packParams: string[]
  about?: PrepTrip['about']
  /** Une activité par clé (`a0`, `a1`…) pour que deux personnes qui en modifient deux ne s'écrasent pas. */
  activities: Record<string, Activity>
}
/** `tripOffers` : offres importées, l'identifiant numérique est aussi celui du document. */
export type OfferDoc = BaseDoc & Omit<Offer, 'id' | 'coord'> & { n: number; lon?: number; lat?: number; hidden?: boolean }
export type PrefsDoc = BaseDoc & Partial<Prefs>


const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export const encodeStep = (st: Step): StepDoc => ({ ...st, proposals: st.proposals.map((lines) => ({ lines })) })
export const decodeStep = (d: StepDoc): Step => ({ ...d, proposals: (d.proposals ?? []).map((p) => p.lines ?? []) })
export const toTrip = (d: WithId<TripDoc>): Trip => ({ name: '', start: '', end: '', memory: '', itinerary: [], ...(d as object), pins: pinsFromDocs(d.pins ?? []) }) as unknown as Trip
export const tripToDoc = ({ id: _id, pins, ...t }: Trip, ownerId: string | null) => ({ ...t, pins: pins.map(pinToDoc), ownerId })

/** `ownerId` Firestore d'un voyage et de sa préparation : null = commun. */
export const ownerUid = (owner: Owner, uidOf: (p: Person) => string | null): string | null => (owner === 'both' ? null : uidOf(owner))

export const toPrep = (d: WithId<PrepDoc>): PrepTrip => ({
  id: d.id,
  name: d.name,
  ideal: d.ideal,
  limit: d.limit,
  steps: STEP_ORDER.map((id) => d.steps?.[id]).filter((s): s is StepDoc => !!s).map(decodeStep),
  pack: d.pack ?? { alex: [], antoine: [], commun: [] },
  packParams: d.packParams ?? [],
  ...(d.about ? { about: d.about } : {}),
  activities: Object.entries(d.activities ?? {})
    .sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)))
    .map(([, a]) => a),
})

/** Ce qui a changé entre deux préparations : une étape modifiée = un champ de `steps` (pas de conflit entre étapes). */
export function prepPatch(before: PrepTrip, after: PrepTrip): DeepPartial<PrepDoc> {
  const patch: DeepPartial<PrepDoc> = {}
  if (before.name !== after.name) patch.name = after.name
  if (before.ideal !== after.ideal) patch.ideal = after.ideal
  if (before.limit !== after.limit) patch.limit = after.limit
  // Une liste de valise modifiée = un champ : la valise de l'autre n'est pas réécrite.
  const pack: Partial<Record<Payer, PackItem[]>> = {}
  for (const who of ['alex', 'antoine', 'commun'] as const) if (!same(before.pack[who], after.pack[who])) pack[who] = after.pack[who]
  if (Object.keys(pack).length) patch.pack = pack
  if (!same(before.packParams, after.packParams)) patch.packParams = after.packParams
  if (!same(before.about, after.about)) patch.about = after.about
  const activities: Record<string, Activity> = {}
  after.activities.forEach((a, i) => {
    if (!same(before.activities[i], a)) activities[`a${i}`] = a
  })
  if (Object.keys(activities).length) patch.activities = activities
  const steps: Partial<Record<Step['id'], StepDoc>> = {}
  for (const s of after.steps) {
    const old = before.steps.find((x) => x.id === s.id)
    if (!same(old, s)) steps[s.id] = encodeStep(s)
  }
  if (Object.keys(steps).length) patch.steps = steps as DeepPartial<PrepDoc>['steps']
  return patch
}

export const prepDoc = (p: PrepTrip, at: number) => ({
  ...(p.about ? { about: p.about } : {}),
  name: p.name,
  ideal: p.ideal,
  limit: p.limit,
  at,
  steps: Object.fromEntries(p.steps.map((s) => [s.id, encodeStep(s)])),
  pack: p.pack,
  packParams: p.packParams,
  activities: Object.fromEntries(p.activities.map((a, i) => [`a${i}`, a])),
})


export const offerToDoc = ({ id, coord, ...o }: Offer) => ({ ...o, n: id, ...(coord ? { lon: coord[0], lat: coord[1] } : {}) })
export const toOffer = (d: WithId<OfferDoc>): Offer => ({
  ...(d as object),
  id: d.n,
  shortcuts: d.shortcuts ?? [],
  zones: d.zones ?? [],
  themes: d.themes ?? [],
  when: d.when ?? [],
  ...(d.lon != null && d.lat != null ? { coord: [d.lon, d.lat] as [number, number] } : {}),
}) as unknown as Offer
