import type { BaseDoc } from '../../lib/data'

export type Slot = 'midi' | 'soir'
export type Votes = Partial<Record<'alex' | 'antoine', number>>

export interface Recipe extends BaseDoc {
  name: string
  ingredients: string[]
  steps: string
  link: string
  /** Légende collée depuis Instagram, à mettre au propre. */
  legend: string
  /** 1 = j'aime, -1 = je n'aime pas, 0 = sans avis. */
  votes: Votes
}
export interface Meal extends BaseDoc {
  date: string
  slot: Slot
  recipeId: string | null
  text: string
}
/** Article coché ou ajouté à la main ; les autres articles se déduisent des recettes. */
export interface ShoppingDoc extends BaseDoc {
  week: string
  key: string
  name: string
  checked: boolean
  manual: boolean
}
export interface Idea extends BaseDoc {
  name: string
  ingredients: string[]
  steps: string
  link: string
  foundAt: number
  status: 'new' | 'kept' | 'refused' | 'expired'
}
export interface Settings extends BaseDoc {
  exclude: string[]
}
