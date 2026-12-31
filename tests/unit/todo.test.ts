import { describe, expect, it } from 'vitest'
import type { Quest } from '../../src/shared/quest/quest'
import { autoLines, dinnerPlanned, visibleTodos, type Input } from '../../src/shared/todo/logic'

const quiet: Input = { me: 'alex', day: 10, isLastDay: false, chooser: 'alex', quest: undefined, habitsLeft: 0, mealPlanned: true, recaps: [] }
const quest = (over: Partial<Quest>): Quest => ({
  month: '2026-12',
  challenge: { emoji: '📸', color: 'honey', title: 'Une photo', both: false, description: '' },
  chooser: 'antoine',
  status: 'accepted',
  checks: { alex: [], antoine: [] },
  review: {},
  ...over,
})
const ids = (over: Partial<Input>) => autoLines({ ...quiet, ...over }).map((l) => l.id)

describe('lignes « À faire »', () => {
  it('rien à faire', () => expect(autoLines(quiet)).toEqual([]))
  it('choisir le défi : à mon tour, jusqu’au 7', () => {
    expect(ids({ day: 3 })).toEqual(['choose'])
    expect(ids({ day: 3, chooser: 'antoine' })).toEqual([])
    expect(ids({ day: 8 })).toEqual([])
  })
  it('répondre au défi proposé par l’autre', () => {
    expect(autoLines({ ...quiet, quest: quest({ status: 'proposed' }) })).toEqual([{ id: 'answer', label: 'Répondre au défi d’Antoine', to: 'quest' }])
    expect(ids({ quest: quest({ status: 'proposed', chooser: 'alex' }) })).toEqual([])
  })
  it('proposer autre chose après un refus', () => {
    expect(ids({ quest: quest({ status: 'refused', chooser: 'alex' }) })).toEqual(['retry'])
    expect(ids({ quest: quest({ status: 'refused' }) })).toEqual([])
  })
  it('cocher, puis faire le bilan', () => {
    expect(ids({ quest: quest({}) })).toEqual(['check'])
    expect(ids({ quest: quest({ checks: { alex: [10], antoine: [] } }) })).toEqual([])
    expect(ids({ quest: quest({}), isLastDay: true })).toEqual(['check', 'review'])
    expect(ids({ quest: quest({ checks: { alex: [10], antoine: [] }, review: { alex: 'yes' } }), isLastDay: true })).toEqual([])
  })
  it('habitudes', () => {
    expect(autoLines({ ...quiet, habitsLeft: 1 })).toEqual([{ id: 'habits', label: '1 habitude à cocher', to: '/habitudes' }])
    expect(autoLines({ ...quiet, habitsLeft: 3 })[0].label).toBe('3 habitudes à cocher')
  })
  it('repas', () => expect(autoLines({ ...quiet, mealPlanned: false })).toEqual([{ id: 'meal', label: 'Prévoir le repas de ce soir', to: '/menu' }]))
  it('récap, après le reste', () => {
    const lines = autoLines({ ...quiet, mealPlanned: false, recaps: [{ key: '2026-12', title: 'Le récap de décembre' }] })
    expect(lines.map((l) => l.id)).toEqual(['meal', 'recap-2026-12'])
    expect(lines[1]).toMatchObject({ label: 'Regarder le récap de décembre', to: '/recap/2026-12' })
  })
})

describe('repas prévu : même règle que le Menu', () => {
  const recipes = [{ id: 'r1' }]
  it('recette existante ou plat écrit', () => {
    expect(dinnerPlanned({ recipeId: 'r1', text: '' }, recipes)).toBe(true)
    expect(dinnerPlanned({ recipeId: null, text: 'Soupe' }, recipes)).toBe(true)
  })
  it('rien, ou recette supprimée', () => {
    expect(dinnerPlanned(undefined, recipes)).toBe(false)
    expect(dinnerPlanned({ recipeId: 'disparue', text: '' }, recipes)).toBe(false)
  })
})

describe('mes trucs', () => {
  const t = (id: string, doneOn: string | null, createdAt: string) => ({ id, text: id, doneOn, createdAt })
  it('garde les non faits et les faits du jour, dans l’ordre d’ajout', () => {
    const items = [t('c', null, '3'), t('hier', '2026-12-30', '1'), t('a', '2026-12-31', '2'), { id: 'x', doneOn: null, createdAt: '0' } as never]
    expect(visibleTodos(items, '2026-12-31').map((i) => i.id)).toEqual(['a', 'c'])
  })
})
