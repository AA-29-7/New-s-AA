import { addDays, dayIndex, daysInMonth, isoDate, parseIso } from '../../shared/lib/dates'
import type { StickerColor } from '../../shared/ui/basics'
import type { CustomMood, DayPage, JournalDoc, Mood } from './types'

export const BASE_MOODS: Mood[] = [
  { id: 'serein', emoji: '😌', label: 'serein', color: 'mint' },
  { id: 'content', emoji: '😊', label: 'content', color: 'honey' },
  { id: 'fier', emoji: '🤩', label: 'fier', color: 'peach' },
  { id: 'fatigue', emoji: '😴', label: 'fatigué', color: 'lavender' },
  { id: 'stresse', emoji: '😬', label: 'stressé', color: 'coral' },
  { id: 'triste', emoji: '😢', label: 'triste', color: 'mist' },
  { id: 'colere', emoji: '😠', label: 'en colère', color: 'rose' },
  { id: 'bof', emoji: '😐', label: 'bof', color: 'neutral' },
]

export const QUESTIONS: string[] = [
  // Travail
  'Qu’est-ce qui t’a donné de l’énergie au travail ?',
  'Qu’aimerais-tu laisser au bureau ce soir ?',
  'Quelle petite victoire au travail mérite d’être notée ?',
  // Couple
  'Quel moment à deux veux-tu garder ?',
  'De quoi aimerais-tu parler à deux bientôt ?',
  'Qu’est-ce qui t’a touché chez l’autre dernièrement ?',
  // Famille et amis
  'À qui as-tu pensé aujourd’hui ?',
  'Quelle conversation te reste en tête ?',
  'Qui aimerais-tu appeler cette semaine ?',
  // Corps et santé
  'Comment va ton corps, là, maintenant ?',
  'Qu’est-ce qui t’a fait du bien physiquement ?',
  'De quoi as-tu besoin pour bien dormir ce soir ?',
  // Projets
  'Sur quel projet as-tu avancé, même un peu ?',
  'Quel petit pas ferais-tu demain ?',
  'Quelle idée te trotte dans la tête ?',
  // Voyages
  'Où aimerais-tu être, là ?',
  'Quel souvenir de voyage t’est revenu ?',
  'Qu’aimerais-tu découvrir bientôt ?',
  // Argent
  'Quelle dépense t’a vraiment fait plaisir ?',
  'Qu’est-ce qui te préoccupe côté argent ?',
  'Pour quoi as-tu envie de mettre de côté ?',
]

const PAGE_ID = /^(.+)_(\d{4}-\d{2}-\d{2})$/

/** La date vient de l'identifiant : un document écrit à moitié reste rattaché à son jour. */
export function pagesByDate(docs: (JournalDoc & { id: string })[], uid: string): Record<string, DayPage> {
  const pages: Record<string, DayPage> = {}
  for (const d of docs) {
    const m = PAGE_ID.exec(d.id)
    if (!m || m[1] !== uid) continue
    const date = m[2]!
    pages[date] = { date, moods: d.moods ?? [], proud: d.proud ?? '', story: d.story ?? '', stars: d.stars ?? 0 }
  }
  return pages
}

export function allMoods(custom: Record<string, CustomMood> = {}): Mood[] {
  const added = Object.entries(custom)
    .filter(([, m]) => m.label && m.emoji)
    .map(([id, m]) => ({ ...m, id }))
    .sort((a, b) => a.id.localeCompare(b.id))
  return [...BASE_MOODS, ...added]
}

const fold = (s: string) => s.trim().toLocaleLowerCase('fr')

/** Null si le mot ou l'émoji manque, ou si le mot est déjà dans la liste visible. */
export function newMood(label: string, emoji: string, color: StickerColor, existing: Mood[]): CustomMood | null {
  const l = label.trim()
  const e = emoji.trim()
  if (!l || !e || existing.some((m) => !m.hidden && fold(m.label) === fold(l))) return null
  return { emoji: e, label: l, color }
}

export function isWritten(page?: DayPage): boolean {
  return !!page && (page.moods.length > 0 || !!page.proud.trim() || !!page.story.trim())
}

const weekKey = (d: Date) => isoDate(addDays(d, -((d.getDay() + 6) % 7)))

/**
 * Jours écrits d'affilée en remontant depuis aujourd'hui (aujourd'hui vide ne casse rien).
 * Un joker par semaine, du lundi au dimanche : un jour manqué est pardonné, sans compter.
 */
export function streak(written: Set<string>, today: Date): number {
  let n = 0
  const jokers = new Set<string>()
  for (let i = 0; i < 3660; i++) {
    const d = addDays(today, -i)
    if (written.has(isoDate(d))) {
      n++
      continue
    }
    if (i === 0) continue
    const week = weekKey(d)
    if (jokers.has(week)) break
    jokers.add(week)
  }
  return n
}

/** Jours du mois, précédés d'une case vide par jour avant le 1er (semaine du lundi). */
export function monthGrid(month: Date): (string | null)[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const blanks = (first.getDay() + 6) % 7
  const days = daysInMonth(first.getFullYear(), first.getMonth())
  return [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: days }, (_, i) => isoDate(addDays(first, i))),
  ]
}

export function questionFor(iso: string, offset: number): string {
  return QUESTIONS[(dayIndex(parseIso(iso)) + offset) % QUESTIONS.length]!
}

/** Null pour un jour futur, impossible ou illisible. */
export function dayFromParam(param: string | undefined, todayIso: string): string | null {
  if (!param || !/^\d{4}-\d{2}-\d{2}$/.test(param)) return null
  return isoDate(parseIso(param)) === param && param <= todayIso ? param : null
}

/**
 * Un texte s'enregistre en entier : tant que le serveur n'a pas confirmé la page, on ne l'ouvre pas à
 * l'écriture, sinon un cache en retard effacerait ce qui a été écrit sur un autre appareil.
 * Hors connexion, on écrit quand même.
 */
export function textsLocked(confirmed: boolean, online: boolean): boolean {
  return online && !confirmed
}

/** Jour affiché : à minuit, on ne change pas de page sous les doigts de la personne qui écrit. */
export function shownDate(shown: string, today: string, writing: boolean): string {
  return writing ? shown : today
}

/** Toucher la dernière étoile coloriée efface la note. */
export function toggleStars(current: number, tapped: number): number {
  return current === tapped ? 0 : tapped
}
