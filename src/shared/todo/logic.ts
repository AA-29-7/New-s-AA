/** Bloc « À faire » : quelles lignes afficher. Fonctions pures. */
import { nameOf, type Person } from '../people'
import { LAUNCH_UNTIL_DAY, type Quest } from '../quest/quest'

/** `to` : une adresse de l'appli, ou `quest` pour descendre jusqu'à la carte de la quête. */
export type Line = { id: string; label: string; to: string }

export type Input = {
  me: Person
  day: number
  isLastDay: boolean
  chooser: Person
  quest?: Quest
  habitsLeft: number
  mealPlanned: boolean
  recaps: { key: string; title: string }[]
}

const ofName = (name: string) => `${/^[aeiouy]/i.test(name) ? 'd’' : 'de '}${name}`

export function autoLines({ me, day, isLastDay, chooser, quest, habitsLeft, mealPlanned, recaps }: Input): Line[] {
  const lines: Line[] = []
  const add = (id: string, label: string, to = 'quest') => lines.push({ id, label, to })

  if (!quest) {
    if (chooser === me && day <= LAUNCH_UNTIL_DAY) add('choose', 'Choisir le défi du mois')
  } else if (quest.status === 'proposed') {
    if (quest.chooser !== me) add('answer', `Répondre au défi ${ofName(nameOf(quest.chooser))}`)
  } else if (quest.status === 'refused') {
    if (quest.chooser === me) add('retry', 'Proposer un autre défi')
  } else {
    if (!quest.checks[me].includes(day)) add('check', 'Cocher le défi du jour')
    if (isLastDay && !quest.review[me]) add('review', 'Faire le bilan du mois')
  }
  if (habitsLeft > 0) add('habits', `${habitsLeft} habitude${habitsLeft > 1 ? 's' : ''} à cocher`, '/habitudes')
  if (!mealPlanned) add('meal', 'Prévoir le repas de ce soir', '/menu')
  for (const r of recaps) add(`recap-${r.key}`, `Regarder ${r.title[0].toLowerCase()}${r.title.slice(1)}`, `/recap/${r.key}`)
  return lines
}

/** Repas prévu comme le Menu l'entend : une recette supprimée ne compte plus. */
export const dinnerPlanned = (meal: { recipeId: string | null; text: string } | undefined, recipes: { id: string }[]) =>
  !!meal?.text || recipes.some((r) => r.id === meal?.recipeId)

export type Todo = { id: string; text: string; doneOn: string | null; createdAt: string }

/** Non faits, et faits aujourd'hui ; un document sans texte est ignoré. */
export const visibleTodos = <T extends Todo>(items: T[], today: string): T[] =>
  items.filter((t) => t.text && (!t.doneOn || t.doneOn === today)).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
