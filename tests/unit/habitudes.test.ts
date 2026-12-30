import { describe, expect, it } from 'vitest'
import { addDays, isoDate, parseIso } from '../../src/shared/lib/dates'
import {
  canCheckDate, doneNow, duelScore, headline, level, periods, points, progressOf, ratioOn, streaks, teamLevel, teamScore, withGoalProgress, todayHabits,
} from '../../src/modules/habitudes/logic'
import type { DayChecks, Habit } from '../../src/modules/habitudes/types'
import type { Person } from '../../src/shared/people'

const h = (patch: Partial<Habit> = {}): Habit => ({
  id: 'x', type: 'daily', nom: 'X', emoji: '🧘', color: 'sage', categoryId: '', owner: 'alex',
  reminder: false, createdAt: '2026-11-01', ...patch,
})
/** Coches de `from` à `to` inclus, avec la valeur donnée. */
function run(from: string, to: string, who: Person[] = ['alex'], value = 1): DayChecks {
  const c: DayChecks = {}
  for (let d = parseIso(from); d <= parseIso(to); d = addDays(d, 1))
    c[isoDate(d)] = Object.fromEntries(who.map((p) => [p, value]))
  return c
}
const at = (iso: string) => parseIso(iso)
const status = (habit: Habit, c: DayChecks, today: string) =>
  Object.fromEntries(periods(habit, c, at(today)).map((p) => [p.start, p.status]))

describe('veille', () => {
  it('on coche aujourd’hui ou la veille, pas avant', () => {
    const t = at('2026-11-13')
    expect(canCheckDate(h(), '2026-11-13', t)).toBe(true)
    expect(canCheckDate(h(), '2026-11-12', t)).toBe(true)
    expect(canCheckDate(h(), '2026-11-11', t)).toBe(false)
    expect(canCheckDate(h(), '2026-11-14', t)).toBe(false)
  })
  it('pas avant la création, ni après l’archivage', () => {
    expect(canCheckDate(h({ createdAt: '2026-11-13' }), '2026-11-12', at('2026-11-13'))).toBe(false)
    expect(canCheckDate(h({ archivedAt: '2026-11-13' }), '2026-11-13', at('2026-11-13'))).toBe(false)
  })
  it('une période encore rattrapable ne casse pas la série', () => {
    const c = run('2026-11-01', '2026-11-11')
    expect(streaks(periods(h(), c, at('2026-11-13'))).current).toBe(11)
    expect(status(h(), c, '2026-11-13')['2026-11-12']).toBe('open')
  })
})

describe('joker', () => {
  it('couvre 2 échecs par mois sans augmenter la série, le 3e la casse', () => {
    const c = { ...run('2026-11-01', '2026-11-04'), ...run('2026-11-06', '2026-11-06'), ...run('2026-11-08', '2026-11-09'), ...run('2026-11-11', '2026-11-12') }
    const s = status(h(), c, '2026-11-12')
    expect([s['2026-11-05'], s['2026-11-07'], s['2026-11-10']]).toEqual(['covered', 'covered', 'failed'])
    expect(streaks(periods(h(), c, at('2026-11-12')))).toEqual({ current: 2, best: 7 })
  })
  it('repart à 2 au changement de mois', () => {
    const habit = h({ createdAt: '2026-11-27' })
    const c = { ...run('2026-11-27', '2026-11-27'), ...run('2026-12-03', '2026-12-05') }
    // 28 et 29 couverts (novembre), 30 casse ; 1er et 2 décembre de nouveau couverts.
    const s = status(habit, c, '2026-12-05')
    expect([s['2026-11-28'], s['2026-11-29'], s['2026-11-30'], s['2026-12-01'], s['2026-12-02']])
      .toEqual(['covered', 'covered', 'failed', 'covered', 'covered'])
  })
})

describe('semaine lundi-dimanche', () => {
  const weekly = h({ type: 'weekly', cible: 3, createdAt: '2026-11-02' }) // lundi
  it('réussie avec `cible` coches entre lundi et dimanche', () => {
    const c = { ...run('2026-11-02', '2026-11-02'), ...run('2026-11-07', '2026-11-08') }
    expect(status(weekly, c, '2026-11-12')['2026-11-02']).toBe('success')
  })
  it('les coches du lundi suivant ne comptent pas pour la semaine d’avant', () => {
    const c = run('2026-11-07', '2026-11-09')
    expect(status(weekly, c, '2026-11-12')['2026-11-02']).toBe('covered')
  })
  it('reste ouverte le lundi (dimanche encore cochable), fermée le mardi', () => {
    expect(status(weekly, {}, '2026-11-09')['2026-11-02']).toBe('open')
    expect(status(weekly, {}, '2026-11-10')['2026-11-02']).toBe('covered')
  })
  it('la semaine de création ne compte jamais comme échec', () => {
    const midweek = h({ type: 'weekly', cible: 3, createdAt: '2026-11-05' })
    expect(status(midweek, {}, '2026-11-20')['2026-11-02']).toBe('neutral')
  })
  it('à cheval sur deux mois : joker du mois du dimanche', () => {
    // Semaines des 16 et 23 novembre ratées (jokers de novembre), 30 nov. - 6 déc. compte en décembre.
    const w = h({ type: 'weekly', cible: 1, createdAt: '2026-11-16' })
    const s = status(w, {}, '2026-12-15')
    expect([s['2026-11-16'], s['2026-11-23'], s['2026-11-30']]).toEqual(['covered', 'covered', 'covered'])
  })
})

describe('types et communes', () => {
  it('quantity : réussie si valeur >= cible', () => {
    const q = h({ type: 'quantity', cible: 8 })
    const c = { ...run('2026-11-01', '2026-11-01', ['alex'], 8), ...run('2026-11-02', '2026-11-02', ['alex'], 7) }
    const s = status(q, c, '2026-11-02')
    expect([s['2026-11-01'], s['2026-11-02']]).toEqual(['success', 'open'])
  })
  it('commune à une seule coche : pas réussie, aucun point', () => {
    const common = h({ owner: 'both' })
    const one = run('2026-11-01', '2026-11-01', ['alex'])
    expect(points(common, one, at('2026-11-01'))).toBe(0)
    expect(points(common, run('2026-11-01', '2026-11-01', ['alex', 'antoine']), at('2026-11-01'))).toBe(10)
  })
  it('après l’archivage plus rien, les points restent', () => {
    const a = h({ archivedAt: '2026-11-03' })
    const list = periods(a, run('2026-11-01', '2026-11-02'), at('2026-11-20'))
    expect(list.map((p) => p.status)).toEqual(['success', 'success', 'neutral'])
    expect(points(a, run('2026-11-01', '2026-11-02'), at('2026-11-20'))).toBe(20)
  })
})

describe('compteur (goal)', () => {
  const g = h({ type: 'goal', cible: 24 })
  it('10 points par quart atteint, 40 au plus', () => {
    const p = (n: number) => points(g, run('2026-11-01', '2026-11-01', ['alex'], n), at('2026-11-01'))
    expect([p(5), p(6), p(12), p(18), p(24), p(99)]).toEqual([0, 10, 20, 30, 40, 40])
  })
  it('une correction à la baisse retire les points', () => {
    const c = { ...run('2026-11-01', '2026-11-01', ['alex'], 12), ...run('2026-11-02', '2026-11-02', ['alex'], -7) }
    expect(points(g, c, at('2026-11-02'))).toBe(0)
  })
  it('commune : le quart compte quand les deux l’ont atteint', () => {
    const c: DayChecks = { '2026-11-01': { alex: 18, antoine: 6 } }
    expect(points(h({ type: 'goal', cible: 24, owner: 'both' }), c, at('2026-11-01'))).toBe(10)
  })
})

describe('corrections de la relecture', () => {
  it('compteur en décimales : 3 × 0,7 atteint 2,1', () => {
    const c = run('2026-11-01', '2026-11-03', ['alex'], 0.7)
    expect(points(h({ type: 'goal', cible: 2.1 }), c, at('2026-11-03'))).toBe(40)
    expect(progressOf(c, 'alex')).toBe(2.1)
  })
  it('weekly : faite dès que la cible de la semaine est atteinte', () => {
    const w = h({ type: 'weekly', cible: 1 })
    expect(doneNow(w, run('2026-11-09', '2026-11-09'), '2026-11-10', 'alex')).toBe(true)
    expect(doneNow(w, {}, '2026-11-10', 'alex')).toBe(false)
  })
  it('archiver ne transforme pas en échec un jour encore rattrapable', () => {
    const a = h({ archivedAt: '2026-11-03' })
    expect(status(a, {}, '2026-11-20')).toEqual({ '2026-11-01': 'covered', '2026-11-02': 'neutral', '2026-11-03': 'neutral' })
  })
})

describe('scores', () => {
  it('score d’équipe sur les communes seulement, niveau tous les 100 points', () => {
    const habits = [h({ id: 'a', owner: 'both' }), h({ id: 'b' })]
    const history = { a: run('2026-11-01', '2026-11-11', ['alex', 'antoine']), b: run('2026-11-01', '2026-11-11') }
    expect(teamScore(habits, history, at('2026-11-11'))).toBe(110)
    expect([teamLevel(0), teamLevel(99), teamLevel(110)]).toEqual([1, 1, 2])
  })
  it('duel : périodes perso de la semaine, terminées ou déjà réussies', () => {
    const habits = [h({ id: 'a' }), h({ id: 'w', type: 'weekly', cible: 3 }), h({ id: 'c', owner: 'both' })]
    // Jeudi 12 : lundi et mardi terminés (1 réussi), mercredi/jeudi ouverts (jeudi réussi).
    const history = { a: { ...run('2026-11-09', '2026-11-09'), ...run('2026-11-12', '2026-11-12') } }
    expect(duelScore(habits, history, 'alex', at('2026-11-12'))).toEqual({ done: 2, total: 3 })
    expect(duelScore(habits, history, 'antoine', at('2026-11-12'))).toEqual({ done: 0, total: 0 })
  })
})

describe('jour', () => {
  it('liste du jour : sans objectifs, weekly tant que la cible n’est pas atteinte', () => {
    const habits = [h({ id: 'g', type: 'goal', cible: 4 }), h({ id: 'w', type: 'weekly', cible: 1 }), h({ id: 'o', owner: 'antoine' })]
    const t = at('2026-11-12')
    expect(todayHabits(habits, {}, 'alex', '2026-11-12', t).map((x) => x.id)).toEqual(['w'])
    expect(todayHabits(habits, { w: run('2026-11-10', '2026-11-10') }, 'alex', '2026-11-12', t)).toEqual([])
  })
  it('une habitude archivée reste comptée les jours d’avant', () => {
    const a = [h({ id: 'a', archivedAt: '2026-11-03' })]
    expect(ratioOn(a, { a: run('2026-11-02', '2026-11-02') }, 'alex', at('2026-11-02'))).toBe(1)
    expect(ratioOn(a, {}, 'alex', at('2026-11-03'))).toBeNull()
  })
  it('part du jour et textes', () => {
    const habits = [h({ id: 'a' }), h({ id: 'b' }), h({ id: 'w', type: 'weekly', cible: 2 })]
    expect(ratioOn(habits, { a: run('2026-11-12', '2026-11-12') }, 'alex', at('2026-11-12'))).toBe(0.5)
    expect([level(null), level(0.3), level(0.7), level(1)]).toEqual([0, 1, 2, 3])
    expect([headline(3), headline(1), headline(0)]).toEqual(['Encore 3 à cocher', 'Plus qu’une habitude', 'Journée bouclée, bravo'])
  })
})

describe('sous-objectifs : habitudes liées à un objectif', () => {
  const goal = h({ id: 'g', type: 'goal', cible: 21 })
  const linked = h({ id: 'run', objectifId: 'g', apport: 5 })
  const free = h({ id: 'stretch', objectifId: 'g', apport: 0 })
  const history = {
    g: run('2026-11-01', '2026-11-01', ['alex'], 2),
    run: run('2026-11-01', '2026-11-02'),
    stretch: run('2026-11-01', '2026-11-05'),
  }
  const total = (habits: (typeof goal)[]) => progressOf(withGoalProgress(habits, history).g ?? {}, 'alex')

  it('chaque coche d’une habitude qui fait avancer ajoute son apport', () => {
    expect(total([goal, linked, free])).toBe(12)
  })
  it('sans toucher à la saisie manuelle, ni aux autres habitudes', () => {
    const out = withGoalProgress([goal, linked], history)
    expect(history.g['2026-11-01']).toEqual({ alex: 2 })
    expect(out.run).toBe(history.run)
  })
  it('un objectif archivé n’avance plus', () => {
    expect(total([{ ...goal, archivedAt: '2026-11-02' }, linked])).toBe(7)
  })
  it('les décimales du jour sont arrondies', () => {
    const out = withGoalProgress([goal, { ...linked, apport: 0.1 }, { ...free, apport: 0.2 }], {
      run: run('2026-11-01', '2026-11-01'),
      stretch: run('2026-11-01', '2026-11-01'),
    })
    expect(out.g?.['2026-11-01']).toEqual({ alex: 0.3 })
  })
  it('une habitude archivée garde ce qu’elle a apporté', () => {
    expect(total([goal, { ...linked, archivedAt: '2026-11-03' }])).toBe(12)
  })
  it('une quantité ne compte que les jours où elle est atteinte', () => {
    const q = h({ id: 'run', type: 'quantity', cible: 8, objectifId: 'g', apport: 1 })
    expect(total([goal, q])).toBe(2)
  })
  it('objectif commun : chacun fait avancer son compteur', () => {
    const g2 = h({ id: 'g', type: 'goal', cible: 10, owner: 'both' })
    const l2 = h({ id: 'run', owner: 'both', objectifId: 'g', apport: 3 })
    const out = withGoalProgress([g2, l2], { run: run('2026-11-01', '2026-11-01', ['antoine']) })
    expect([progressOf(out.g ?? {}, 'alex'), progressOf(out.g ?? {}, 'antoine')]).toEqual([0, 3])
  })
})
