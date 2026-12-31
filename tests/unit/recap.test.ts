import { describe, expect, it } from 'vitest'
import { available, entriesFor, latest, putAway, parsePeriod, related, shift, until } from '../../src/modules/recap/period'
import { duel, monthsOf, personHabits } from '../../src/modules/recap/habits'
import { bingoOf, bingosOfYear, questOf, questsOfYear, type BingoSheet } from '../../src/modules/recap/games'
import type { Quest } from '../../src/shared/quest/quest'
import { mealsOf, outingsOf } from '../../src/modules/recap/outings'
import { newTrip } from '../../src/modules/carnet/logic'
import type { Expense, Trip } from '../../src/modules/carnet/types'
import { buildCards, type RecapInput } from '../../src/modules/recap/cards'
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
    expect(r).toMatchObject({ done: 6, counted: 10, rate: 0.6, bestRun: { length: 6, weekly: false }, points: 60, worst: null })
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

const quest = (status: Quest['status']): Quest => ({
  month: '2027-01', chooser: 'alex', status, review: { alex: 'yes' }, checks: { alex: [1, 2, 3], antoine: [1] },
  challenge: { emoji: '📵', color: 'mist', title: 'Sans écran', both: true, description: '' },
})
const sheet = (person: Person, cells: number[], month = '2027-01'): BingoSheet =>
  ({ month, person, done: Object.fromEntries(cells.map((i) => [i, `${month}-05`])) })

describe('quête et bingo', () => {
  it('quête lancée seulement', () => {
    expect(questOf({ '2027-01': quest('accepted') }, '2027-01', '2027-02')).toMatchObject({ outcome: 'done', days: { alex: 3, antoine: 1 } })
    expect(questOf({ '2027-01': quest('refused') }, '2027-01', '2027-02')).toBeNull()
    expect(questsOfYear({ '2027-01': quest('accepted') }, '2027', '2027-02')).toEqual({ launched: 1, done: 1 })
  })
  it('bingo : cases, lignes, première ligne', () => {
    const r = bingoOf('2027-01', [sheet('alex', [0, 1, 2]), sheet('antoine', [0])])
    expect(r).toMatchObject({ count: { alex: 3, antoine: 1 }, lines: { alex: 1, antoine: 0 }, winners: ['alex'] })
  })
  it('pas de carte avant janvier 2027 ni sans case cochée', () => {
    expect(bingoOf('2026-12', [sheet('alex', [0], '2026-12')])).toBeNull()
    expect(bingoOf('2027-01', [])).toBeNull()
  })
  it('année : total des mois', () => {
    const r = bingosOfYear('2027', [sheet('alex', [0, 1, 2]), sheet('alex', [4], '2027-02')])
    expect(r).toMatchObject({ count: { alex: 4, antoine: 0 }, lines: { alex: 1, antoine: 0 }, firsts: { alex: 1, antoine: 0 } })
  })
})

const trip = (start: string, end: string, over: Partial<Trip> = {}): Trip =>
  ({ ...newTrip('v', 'Rome', 'both', start, end, 'Italie'), ...over })
const spend = () => [{ amount: 100 } as Expense]

describe('voyages et menu', () => {
  const later = day('2027-03-01')
  it('voyage à cheval : jours répartis, dépense au mois du départ', () => {
    const t = [trip('2027-01-28', '2027-02-03')]
    expect(outingsOf(t, spend, 'both', P('2027-01'), later)).toMatchObject({ days: 4, spent: 100, countries: ['Italie'] })
    expect(outingsOf(t, spend, 'both', P('2027-02'), later)).toMatchObject({ days: 3, spent: 0 })
  })
  it('ni à venir, ni annulé, ni idée ; sans retour = un jour', () => {
    const jan = P('2027-01')
    expect(outingsOf([trip('2027-01-20', '2027-01-25')], spend, 'both', jan, day('2027-01-10')).list).toEqual([])
    expect(outingsOf([trip('2027-01-02', '2027-01-03', { state: 'annule' }), trip('', '')], spend, 'both', jan, later).list).toEqual([])
    expect(outingsOf([trip('2027-01-02', '')], spend, 'both', jan, later).days).toBe(1)
  })
  it('plats revenus, recette supprimée ignorée', () => {
    const meal = (d: number, recipeId: string | null, text = '') => ({ date: `2027-01-0${d}`, recipeId, text })
    const meals = [meal(1, 'r1'), meal(2, 'r1'), meal(3, 'gone'), meal(4, null, 'Pizza'), meal(5, null, 'pizza'), meal(6, null, 'Pizza'), meal(9, 'r1')]
    expect(mealsOf(meals, [{ id: 'r1', name: 'Dahl' }], P('2027-01'), day('2027-01-07'))).toEqual({
      count: 6, top: [{ name: 'Pizza', times: 3 }, { name: 'Dahl', times: 2 }],
    })
  })
})

const input = (over: Partial<RecapInput> = {}): RecapInput => ({
  habits: [], history: {}, trips: [], expensesOf: () => [], meals: [], recipes: [], quests: {}, bingos: [], ...over,
})
const ids = (i: RecapInput, me: Person = 'alex', key = '2027-01', now = '2027-02-05') =>
  buildCards(i, me, P(key), day(now)).map((c) => c.id)

describe('cartes', () => {
  it('mois sans rien : une seule carte', () => {
    expect(ids(input())).toEqual(['vide'])
  })
  const full = input({
    habits: [habit({}), habit({ id: 'a', owner: 'antoine' })],
    history: { h: days(1, 20), a: days(1, 10, 'antoine') },
    trips: [trip('2027-01-02', '2027-01-04')],
    bingos: [sheet('alex', [0])],
  })
  it('mon chapitre d’abord, cartes vides sautées', () => {
    expect(ids(full)).toEqual(['intro', 'moi-habits', 'moi-bingo', 'autre-habits', 'nous-duel', 'nous-bingo', 'nous-trips', 'fin'])
    expect(buildCards(full, 'antoine', P('2027-01'), day('2027-02-05'))[1]).toMatchObject({ id: 'moi-habits', person: 'antoine' })
  })
  it('« jusqu’ici » pendant le mois', () => {
    const intro = (now: string) => JSON.stringify(buildCards(full, 'alex', P('2027-01'), day(now))[0])
    expect(intro('2027-01-30')).toContain('jusqu’ici')
    expect(intro('2027-02-05')).not.toContain('jusqu’ici')
  })
  it('accorde une seule réussite au singulier', () => {
    const one = input({ habits: [habit({ owner: 'both' })], history: { h: { '2027-01-01': { alex: 1, antoine: 1 } } } })
    expect(buildCards(one, 'alex', P('2027-01'), day('2027-02-05')).find((c) => c.id === 'nous-habits')?.text).toMatch(/^1 réussite sur /)
  })
  it('année : meilleur mois', () => {
    expect(ids(full, 'alex', '2027', '2027-12-31')).toContain('moi-best-month')
  })
})

describe('corrections de la relecture', () => {
  const feb = day('2027-02-05')
  const cardsOf = (i: RecapInput) => buildCards(i, 'alex', P('2027-01'), feb)
  const card = (i: RecapInput, id: string) => cardsOf(i).find((c) => c.id === id)

  it('l’année 2026 compte tous ses mois commencés, pas seulement décembre', () => {
    const keys = monthsOf(P('2026'), day('2026-12-30')).map((m) => m.key)
    expect(keys).toHaveLength(12)
    expect(keys[10]).toBe('2026-11')
  })
  it('série : des semaines valent sept jours, avec leur unité', () => {
    const weekly = habit({ id: 'w', type: 'weekly', cible: 1, createdAt: '2027-01-04' })
    const h = { w: { '2027-01-04': { alex: 1 }, '2027-01-11': { alex: 1 } }, h: days(1, 6) }
    expect(personHabits([habit({}), weekly], h, 'alex', P('2027-01'), feb).bestRun).toEqual({ length: 2, weekly: true })
  })
  it('jamais « la mieux tenue » à 0 %, ni « souffert » à égalité', () => {
    const two = [habit({}), habit({ id: 'b' })]
    expect(personHabits(two, {}, 'alex', P('2027-01'), feb)).toMatchObject({ best: null, worst: null })
    expect(personHabits(two, { h: days(1, 5), b: days(1, 5) }, 'alex', P('2027-01'), feb).worst).toBeNull()
    expect(cardsOf(input({ habits: two })).length).toBeGreaterThan(0)
    expect(buildCards(input({ habits: two }), 'alex', P('2027'), day('2027-12-31')).map((c) => c.id)).not.toContain('moi-best-month')
  })
  it('un compteur corrigé ne donne pas de points négatifs', () => {
    const goal = habit({ id: 'g', type: 'goal', cible: 8, createdAt: '2026-12-01' })
    const h = { g: { '2026-12-31': { alex: 4 }, '2027-01-01': { alex: -4 } } }
    expect(personHabits([goal], h, 'alex', P('2027-01'), feb).points).toBe(0)
  })
  it('objectif commun seul : pas de « 0 sur 0 »', () => {
    const goal = habit({ id: 'g', type: 'goal', owner: 'both', cible: 4 })
    const i = input({ habits: [goal], history: { g: { '2027-01-05': { alex: 2, antoine: 2 } } } })
    expect(card(i, 'nous-habits')?.text).toBe('Vos objectifs à deux avancent.')
  })
  it('voyage sans pays : pas de séparateur vide', () => {
    const i = input({ trips: [trip('2027-01-02', '2027-01-03', { country: '' })] })
    expect(buildCards(i, 'alex', P('2027'), day('2027-12-31')).find((c) => c.id === 'nous-trips')?.text).toBe('1 voyage · Le plus long : Rome')
  })
  it('un seul repas au singulier', () => {
    const i = input({ meals: [{ date: '2027-01-02', recipeId: null, text: 'Soupe' }] })
    expect(card(i, 'nous-menu')?.text).toBe('repas prévu.')
  })
  it('l’année se rejoint depuis le mois, et un récap reste accessible toute l’année', () => {
    expect(related(P('2026-12'), day('2027-03-10'))?.key).toBe('2026')
    expect(related(P('2026'), day('2027-03-10'))?.key).toBe('2026-12')
    expect(related(P('2027'), day('2027-03-10'))?.key).toBe('2027-03')
    expect(latest(day('2027-03-10'))?.key).toBe('2027-02')
    expect(latest(day('2026-12-10'))?.key).toBe('2026-12')
    expect(latest(day('2026-11-10'))).toBeNull()
  })
})

describe('un récap vu quitte l’accueil', () => {
  const dec = () => P('2026-12')
  it('reste tant qu’il n’a pas été vu', () => {
    expect(putAway(dec(), undefined, day('2027-01-02'))).toBe(false)
  })
  it('s’en va une fois vu', () => {
    expect(putAway(dec(), '2027-01-01', day('2027-01-02'))).toBe(true)
    expect(putAway(dec(), '2026-12-31', day('2026-12-31'))).toBe(true)
  })
  it('vu avant la fin du mois : revient une fois, complet', () => {
    expect(putAway(dec(), '2026-12-31', day('2027-01-01'))).toBe(false)
  })
})
