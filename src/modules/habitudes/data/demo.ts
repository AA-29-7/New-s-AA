import { addDays, isoDate } from '../../../shared/lib/dates'
import { doers } from '../logic'
import type { Category, Habit, History } from '../types'

/**
 * Données de démonstration des Habitudes (reprises du prototype), semées
 * seulement avec VITE_SEED_DEMO=true. L'historique est généré de façon
 * déterministe autour de la date du premier lancement. Les identifiants
 * diffèrent de ceux de l'ancien modèle.
 */
export const DEMO_CATEGORIES: Category[] = [
  { id: 'bien', name: 'Bien-être', emoji: '🧘', color: 'sage' },
  { id: 'sport', name: 'Sport', emoji: '🏃', color: 'coral' },
  { id: 'learn', name: 'Apprendre', emoji: '📖', color: 'honey' },
  { id: 'home', name: 'Maison', emoji: '🧹', color: 'mist' },
]

const HISTORY_DAYS = 45

export function DEMO_HABITS(today: Date): Habit[] {
  const createdAt = isoDate(addDays(today, -HISTORY_DAYS))
  const habit = (id: string, nom: string, emoji: string, categoryId: string, owner: Habit['owner'], patch: Partial<Habit> = {}): Habit => ({
    id, type: 'daily', nom, emoji, categoryId, color: 'sage', owner, reminder: false, createdAt, ...patch,
  })
  return [
    habit('d1', 'Méditer 10 minutes', '🧘', 'bien', 'alex'),
    habit('d2', 'Lire 20 pages', '📖', 'learn', 'alex'),
    habit('d3', 'Courir', '🏃', 'sport', 'antoine', { type: 'weekly', cible: 3, joursSouhaites: [true, false, true, false, true, false, false] }),
    habit('d4', 'Boire de l’eau', '💧', 'bien', 'antoine', { type: 'quantity', cible: 8, unite: 'verres' }),
    habit('d5', 'Marcher ensemble', '🚶', 'sport', 'both'),
    habit('d6', 'Pas d’écran après 23 h', '📵', 'bien', 'both'),
    habit('d7', 'Lire 24 livres', '📚', 'learn', 'alex', { type: 'goal', cible: 24, unite: 'livres' }),
    habit('d8', 'Mots de portugais', '🇵🇹', 'learn', 'both', { type: 'goal', cible: 200, unite: 'mots' }),
  ]
}

/** Pseudo-aléatoire stable (mêmes coches à chaque génération). */
function rand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function seedHistory(today: Date): History {
  const history: History = {}
  DEMO_HABITS(today).forEach((h, k) => {
    const r = rand(17 + k * 101)
    const checks: History[string] = {}
    for (let i = HISTORY_DAYS; i >= 1; i--) {
      // Un objectif avance par petites touches ; les autres sont cochés presque chaque jour.
      const chance = h.type === 'goal' ? 0.25 : h.type === 'weekly' ? 0.45 : 0.8
      const value = h.type === 'quantity' ? (h.cible ?? 1) : h.type === 'goal' ? Math.ceil((h.cible ?? 1) / 20) : 1
      const people = doers(h).filter(() => r() < chance)
      if (people.length) checks[isoDate(addDays(today, -i))] = Object.fromEntries(people.map((p) => [p, value]))
    }
    history[h.id] = checks
  })
  return history
}

export const EMOJIS = ['🧘', '📖', '💧', '🏃', '🛏️', '🥗', '🧹', '🎸', '💪', '🚶', '🧠', '✍️', '🎨', '🌿', '☀️', '🍎']
