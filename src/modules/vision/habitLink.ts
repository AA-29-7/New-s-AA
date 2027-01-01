/** Ce qu'un objectif d'Habitudes apporte à la Vision. Fonction pure. */
import type { Person } from '../../shared/people'
import { doneOn, progressOf } from '../habitudes/logic'
import type { Habit, History } from '../habitudes/types'
import { COUNT_FROM, type Linked } from './logic'

export function habitLink(goal: Habit, all: Habit[], shown: History, manual: History, me: Person): Linked {
  const steps = Object.values(goal.etapes ?? {}).filter((s) => !s.retire)
  const stepsDone = steps.filter((s) => s.fait).length
  const checked = all
    .filter((h) => h.objectifId === goal.id)
    .flatMap((h) => Object.keys(manual[h.id] ?? {}).filter((d) => d >= COUNT_FROM && doneOn(h, manual[h.id], d, me)))
  const counted = Object.entries(shown[goal.id] ?? {}).filter(([, v]) => v[me]).map(([d]) => d)
  const lastOn = [...checked, ...counted, ...steps.map((s) => s.fait)].filter(Boolean).sort().at(-1)
  return {
    done: goal.cible ? progressOf(shown[goal.id] ?? {}, me) : stepsDone,
    total: goal.cible ?? steps.length,
    steps: stepsDone,
    habitChecks: checked.length,
    ...(lastOn ? { lastOn } : {}),
  }
}
