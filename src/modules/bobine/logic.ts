/** Logique de la Bobine : pure, sans React ni Firebase. */
import { addDays, isoDate, parseIso } from '../../shared/lib/dates'
import type { Person } from '../../shared/people'
import type { Film, Kind, ListId, Rating } from './types'

/** Films et séries ont chacun leur numérotation TMDb : le genre fait partie de la clé. */
export const titleKey = (kind: Kind, tmdbId: number) => `${kind}-${tmdbId}`

/** Identifiants fixes : un titre ne figure qu'une fois par liste et par personne. */
export const filmId = (list: ListId, kind: Kind, tmdbId: number) => `${list}_${titleKey(kind, tmdbId)}`
export const ratingId = (kind: Kind, tmdbId: number, uid: string) => `${titleKey(kind, tmdbId)}_${uid}`

/** À deux, une seule coche suffit ; seul, seule la mienne compte. */
export function alreadySeen(ratings: Rating[], key: string, mode: 'solo' | 'duo', me: Person): boolean {
  return ratings.some((r) => r.seen && titleKey(r.kind, r.tmdbId) === key && (mode === 'duo' || r.person === me))
}

/** Lundi de la semaine (lundi → dimanche). */
const monday = (d: Date) => addDays(d, -((d.getDay() + 6) % 7))

/** Semaines d'affilée avec au moins un titre vu par moi ; la semaine en cours peut rester vide. */
export function weekStreak(ratings: Rating[], me: Person, today: Date): number {
  const weeks = new Set<string>()
  for (const r of ratings) {
    if (r.person === me && r.seen && r.seenOn) weeks.add(isoDate(monday(parseIso(r.seenOn))))
  }
  let week = monday(today)
  if (!weeks.has(isoDate(week))) week = addDays(week, -7)
  let streak = 0
  while (weeks.has(isoDate(week))) {
    streak++
    week = addDays(week, -7)
  }
  return streak
}

const THRESHOLDS = [1, 10, 25, 50]

/** Paliers de titres vus déjà atteints. */
export const badges = (count: number) => THRESHOLDS.filter((t) => count >= t)

/** Le prochain palier à atteindre ; `undefined` une fois tous les badges obtenus. */
export const nextBadge = (count: number) => THRESHOLDS.find((t) => count < t)

/** « N à voir » : la liste commune et la mienne, un titre présent dans les deux compté une fois. */
export function toWatchCount(films: Film[], ratings: Rating[], me: Person): number {
  const todo = [...listFilms(films, ratings, 'commune', false), ...listFilms(films, ratings, me, false)]
  return new Set(todo.map((f) => titleKey(f.kind, f.tmdbId))).size
}

/**
 * Date à écrire avec une modification de fiche ; `undefined` : on ne touche pas à celle qui existe.
 * `seenOn: null` passé explicitement veut dire « vu, sans date ».
 */
export function seenDate(
  patch: Partial<Pick<Rating, 'seen' | 'seenOn'>>,
  previous: Pick<Rating, 'seenOn'> | undefined,
  today: Date,
): string | null | undefined {
  if (!patch.seen || patch.seenOn !== undefined) return patch.seenOn
  return previous?.seenOn ? undefined : isoDate(today)
}

/** Vu, du point de vue d'une liste : l'un des deux pour la commune, son propriétaire sinon. */
export function seenBy(ratings: Rating[], key: string, list: ListId): boolean {
  return ratings.some((r) => r.seen && titleKey(r.kind, r.tmdbId) === key && (list === 'commune' || r.person === list))
}

/** Les titres d'une liste, « vus » ou « à voir », par ordre alphabétique. */
export function listFilms<T extends Film>(films: T[], ratings: Rating[], list: ListId, seen: boolean): T[] {
  return films
    .filter((f) => f.list === list && seenBy(ratings, titleKey(f.kind, f.tmdbId), list) === seen)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

/** « À noter » : ce que j'ai choisi de regarder et pas encore coché, le plus récent d'abord. */
export function toRate(ratings: Rating[], me: Person): Rating[] {
  return ratings.filter((r) => r.person === me && r.chosenAt && !r.seen).sort((a, b) => b.chosenAt! - a.chosenAt!)
}

/** Le titre désigné par l'adresse `titre/:kind/:id`, ou null si elle n'a pas de sens. */
export function parseTitleRoute(kind?: string, id?: string): { kind: Kind; tmdbId: number } | null {
  if ((kind !== 'movie' && kind !== 'tv') || !/^[1-9]\d*$/.test(id ?? '')) return null
  return { kind, tmdbId: Number(id) }
}
