import type { Owner, Person } from '../../shared/people'
import type { StickerColor } from '../../shared/ui'

export type HabitType = 'daily' | 'weekly' | 'quantity' | 'goal'

export interface Category {
  id: string
  name: string
  emoji: string
  color: StickerColor
}

/** Sous-objectif à faire une fois. */
export interface Step {
  nom: string
  /** Date à laquelle il a été coché ; '' = à faire. */
  fait: string
  /** Retiré de la liste (supprimé, ou devenu une habitude). */
  retire?: boolean
}

export interface Habit {
  id: string
  type: HabitType
  nom: string
  emoji: string
  color: StickerColor
  /** '' = sans catégorie : le fond vient alors de `color`. */
  categoryId: string
  owner: Owner
  /** weekly : coches par semaine ; quantity : par jour ; goal : total à atteindre. */
  cible?: number
  unite?: string
  /** quantity de boisson : ce qu'ajoute un toucher sur le verre ; 0 = 25 cl. */
  pas?: number
  /** weekly, facultatif : simple repère, lundi en premier. */
  joursSouhaites?: boolean[]
  /** goal : date visée, 'YYYY-MM-DD'. */
  echeance?: string
  reminder: boolean
  /** goal : étapes à faire une fois, par identifiant. */
  etapes?: Record<string, Step>
  /** Habitude programmée pour un objectif. */
  objectifId?: string
  /** Ce que chaque coche ajoute au compteur de l'objectif ; 0 = rien. */
  apport?: number
  /** Dates locales 'YYYY-MM-DD'. */
  createdAt: string
  archivedAt?: string
}

/** Date → personne → valeur de sa coche. */
export type DayChecks = Record<string, Partial<Record<Person, number>>>
/** Identifiant d'habitude → coches. */
export type History = Record<string, DayChecks>
