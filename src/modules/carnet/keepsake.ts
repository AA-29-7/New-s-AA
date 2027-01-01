/** Vidéo et affiche d'un voyage : ce qu'on y met et quand. Fonctions pures. */
import { nameOf, type Person } from '../../shared/people'
import { canRemember, isPast, souvenirs } from './logic'
import { orderedPins, pinId } from './steps'
import type { Photo, Pin, Trip } from './types'

/** Ce qui manque pour débloquer la vidéo et l'affiche, ou null si tout y est. */
export function keepsakeLock(trip: Trip, photos: number, me: Person, today = new Date()): string | null {
  if (!isPast(trip, today)) return 'Disponible au retour.'
  if (souvenirs(trip).shown.length === 0 && !trip.memory) {
    if (canRemember(trip, me, today)) return trip.owner === 'both' ? 'Écrivez vos deux souvenirs préférés pour les débloquer.' : 'Écris ton souvenir préféré pour les débloquer.'
    if (trip.state) return 'Réactive le voyage pour écrire les souvenirs et les débloquer.'
    return `Se débloque quand ${nameOf(trip.owner as Person)} aura écrit son souvenir.`
  }
  if (photos === 0) return 'Ajoutez au moins une photo pour les débloquer.'
  return null
}

export interface Stop {
  id: string
  name: string
  date: string
  photo?: Photo
}

/** Les lieux dans l'ordre du voyage, chacun avec sa meilleure photo (légendée d'abord). */
export function stopsOf(pins: Pin[], photos: Photo[]): Stop[] {
  return orderedPins(pins).map((pin) => {
    const id = pinId(pin)
    const here = photos.filter((p) => p.data && p.place === id)
    return { id, name: pin[0], date: pin[3]?.date ?? '', photo: here.find((p) => p.caption) ?? here[0] }
  })
}

export interface Moment {
  photo: Photo
  title: string
}

/** Les moments forts : une photo par étape, puis les autres photos du voyage. */
export function pickMoments(pins: Pin[], photos: Photo[], max: number): Moment[] {
  const stops = stopsOf(pins, photos)
  const first = stops.flatMap((s) => (s.photo ? [s.photo] : []))
  const rest = photos.filter((p) => p.data && !first.includes(p))
  return [...first, ...rest].slice(0, max).map((photo) => ({ photo, title: photo.caption || (stops.find((s) => s.id === photo.place)?.name ?? '') }))
}

export type SceneKind = 'title' | 'route' | 'photo' | 'memories' | 'end'

export interface Scene {
  kind: SceneKind
  seconds: number
  /** Rang de la photo, pour les scènes `photo`. */
  n: number
}

export const MAX_MOMENTS = 10
export const MAX_STOPS = 6

/** Le déroulé de la vidéo : titre, parcours, photos, souvenirs, bilan. */
export function storyboard({ moments, stops, quotes }: { moments: number; stops: number; quotes: number }) {
  const scene = (kind: SceneKind, seconds: number, n = 0): Scene => ({ kind, seconds, n })
  const scenes = [
    scene('title', 3.5),
    ...(stops > 1 ? [scene('route', 5)] : []),
    ...Array.from({ length: Math.min(moments, MAX_MOMENTS) }, (_, i) => scene('photo', 2.6, i)),
    ...(quotes > 0 ? [scene('memories', 5)] : []),
    scene('end', 4),
  ]
  return { scenes, duration: scenes.reduce((a, s) => a + s.seconds, 0) }
}

/** La scène à l'instant `t` (secondes) et son avancement de 0 à 1. */
export function sceneAt(scenes: Scene[], t: number) {
  let start = 0
  for (const [index, scene] of scenes.entries()) {
    if (t < start + scene.seconds) return { index, scene, progress: Math.max(0, (t - start) / scene.seconds) }
    start += scene.seconds
  }
  return { index: scenes.length - 1, scene: scenes[scenes.length - 1], progress: 1 }
}

const FORMATS = [
  { mime: 'video/mp4;codecs=avc1', type: 'video/mp4', ext: 'mp4' },
  { mime: 'video/mp4', type: 'video/mp4', ext: 'mp4' },
  { mime: 'video/webm;codecs=vp9', type: 'video/webm', ext: 'webm' },
  { mime: 'video/webm', type: 'video/webm', ext: 'webm' },
]

/** Le MP4 se partage partout ; le WebM sert de repli. */
export const videoFormat = (supported: (mime: string) => boolean) => FORMATS.find((f) => supported(f.mime)) ?? null

/** Place les jours sur l'affiche : une colonne, deux si besoin ; au-delà, la dernière case compte le reste. */
export function dayGrid(count: number, space: number) {
  const perColumnMax = Math.max(1, Math.floor(space / 30))
  const columns = count > perColumnMax ? 2 : 1
  const capacity = perColumnMax * columns
  const shown = count > capacity ? capacity - 1 : count
  const hidden = count - shown
  const perColumn = Math.ceil((shown + (hidden ? 1 : 0)) / columns)
  return { columns, shown, hidden, perColumn, height: Math.min(46, Math.floor(space / Math.max(1, perColumn))) }
}
