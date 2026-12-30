import type { BaseDoc } from '../../lib/data/types'
import type { StickerColor } from '../../shared/ui/basics'

export interface Mood {
  id: string
  emoji: string
  label: string
  color: StickerColor
  /** Retirée de la liste ; reste affichée sur les jours où elle a été choisie. */
  hidden?: boolean
}
export type CustomMood = Omit<Mood, 'id'>

/** `<uid>_<AAAA-MM-JJ>` : une page ; `<uid>_humeurs` : les humeurs ajoutées. Toujours privé. */
export interface JournalDoc extends BaseDoc {
  date?: string
  moods?: string[]
  proud?: string
  /** Facilité à trouver sa fierté : 1 (difficile) à 3 (facile), 0 ou absent = non noté. */
  stars?: number
  story?: string
  custom?: Record<string, CustomMood>
}

export interface DayPage {
  date: string
  moods: string[]
  proud: string
  story: string
  stars: number
}
