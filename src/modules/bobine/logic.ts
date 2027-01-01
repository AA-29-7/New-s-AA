/** Logique de la Bobine : pure, sans React ni Firebase. */
import { addDays, isoDate, parseIso } from '../../shared/lib/dates'
import type { Person } from '../../shared/people'
import type { Kind, ListId, Rating } from './types'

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
