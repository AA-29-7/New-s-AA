import { describe, expect, it } from 'vitest'
import { available, entriesFor, parsePeriod, shift, until } from '../../src/modules/recap/period'
import { duel, monthsOf, personHabits } from '../../src/modules/recap/habits'
import type { Habit } from '../../src/modules/habitudes/types'
import type { Person } from '../../src/shared/people'
import { parseIso } from '../../src/shared/lib/dates'

const day = (iso: string) => parseIso(iso)
const P = (k: string) => parsePeriod(k)!

describe('périodes', () => {
  it('lit les adresses', () => {
    expect(P('2027-02')).toEqual({ key: '2027-02', kind: 'month', from: '2027-02-01', to: '2027-02-28' })
    expect(P('2027')).toEqual({ key: '2027', kind: 'year', from: '2027-01-01', to: '2027-12-31' })
    for (const k of ['2027-13', '2027-00', 'abc', '27-01']) expect(parsePeriod(k)).toBeNull()
  })
  it('refuse le futur et avant le premier récap', () => {
    expect(available(P('2027-02'), day('2027-01-31'))).toBe(false)
    expect(available(P('2026-11'), day('2027-01-31'))).toBe(false)
    expect(available(P('2025'), day('2027-01-31'))).toBe(false)
    expect(available(P('2026-12'), day('2026-12-05'))).toBe(true)
  })
  it('cartes de l’accueil : 3 derniers jours au 7, année du 29 décembre au 7 janvier', () => {
    const keys = (iso: string) => entriesFor(day(iso)).map((p) => p.key)
    expect(keys('2026-12-28')).toEqual([])
    expect(keys('2026-12-29')).toEqual(['2026-12', '2026'])
    expect(keys('2027-01-07')).toEqual(['2026-12', '2026'])
    expect(keys('2027-01-08')).toEqual([])
    expect(keys('2027-01-28')).toEqual([])
    expect(keys('2027-01-29')).toEqual(['2027-01'])
  })
  it('avance, recule, et s’arrête à aujourd’hui', () => {
    expect(shift(P('2027-01'), -1).key).toBe('2026-12')
    expect(shift(P('2027'), -1).key).toBe('2026')
    expect(until(P('2027-01'), day('2027-01-10'))).toBe('2027-01-10')
    expect(until(P('2027-01'), day('2027-03-01'))).toBe('2027-01-31')
  })
})

const habit = (over: Partial<Habit>): Habit => ({
  id: 'h', type: 'daily', nom: 'Lire', emoji: '📖', color: 'sage', categoryId: '',
  owner: 'alex', reminder: false, createdAt: '2027-01-01', ...over,
})
const days = (from: number, to: number, p: Person = 'alex') =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`2027-01-${String(from + i).padStart(2, '0')}`, { [p]: 1 }]))

describe('habitudes', () => {
  const today = day('2027-02-05')
  it('habitude créée en cours de mois : jokers non comptés comme réussites', () => {
    const r = personHabits([habit({ createdAt: '2027-01-22' })], { h: days(22, 27) }, 'alex', P('2027-01'), today)
    expect(r).toMatchObject({ done: 6, counted: 10, rate: 0.6, bestRun: 6, points: 60, worst: null })
  })
  it('habitude archivée en cours de mois : gardée jusqu’à l’archivage', () => {
    const r = personHabits([habit({ archivedAt: '2027-01-11' })], { h: days(1, 8) }, 'alex', P('2027-01'), today)
    expect(r).toMatchObject({ done: 8, counted: 9 })
  })
  it('objectif : progression et quarts gagnés dans le mois', () => {
    const goal = habit({ id: 'g', type: 'goal', cible: 8, unite: 'livres', createdAt: '2026-12-01' })
    const r = personHabits([goal], { g: { '2026-12-20': { alex: 2 }, '2027-01-05': { alex: 3 } } }, 'alex', P('2027-01'), today)
    expect(r.goals).toEqual([{ nom: 'Lire', emoji: '📖', added: 3, unite: 'livres' }])
    expect(r.points).toBe(10)
  })
  it('sans habitude : ni NaN ni gagnant par défaut', () => {
    expect(personHabits([], {}, 'antoine', P('2027-01'), today)).toMatchObject({ rate: null, counted: 0, best: null })
    expect(duel({ alex: 0.5, antoine: null })).toBeNull()
    expect(duel({ alex: 0.5, antoine: 0.5 })).toBe('tie')
    expect(duel({ alex: 0.4, antoine: 0.5 })).toBe('antoine')
  })
  it('les mois d’une année', () => {
    expect(monthsOf(P('2027'), day('2027-03-02')).map((m) => m.key)).toEqual(['2027-01', '2027-02', '2027-03'])
  })
})
