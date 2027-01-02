import { describe, expect, it } from 'vitest'
import { habitLink } from '../../src/modules/vision/habitLink'
import type { Habit } from '../../src/modules/habitudes/types'
import {
  canActivate, levelOf, mergeImport, nextSteps, parseImport, points, progress, stalled, type Objective, type VisionStep,
  suggestions, missingBosses,
} from '../../src/modules/vision/logic'

const step = (text: string, done = false, removed = false): VisionStep => ({ text, done, removed })
const obj = (steps: Record<string, VisionStep> = {}, more: Partial<Objective> = {}): Objective => ({
  id: 'a', name: 'A', domain: 'Sport', when: '', active: true, order: 0, steps, reward: '', touchedOn: '2027-03-01', ...more,
})

describe('avancement', () => {
  it('ne compte pas une étape retirée', () => {
    expect(progress(obj({ s1: step('a', true), s2: step('b'), s3: step('c', true, true) }))).toEqual({ done: 1, total: 2, ratio: 0.5 })
  })
  it('vient du lien quand il y en a un, sans dépasser 1 ni diviser par zéro', () => {
    const o = obj({ s1: step('a') })
    expect(progress(o, { done: 30, total: 24, steps: 0, habitChecks: 0 }).ratio).toBe(1)
    expect(progress(o, { done: 0, total: 0, steps: 0, habitChecks: 0 }).ratio).toBe(0)
  })
  it('montre les prochaines étapes dans l’ordre', () => {
    const o = obj({ s3: step('c'), s1: step('a', true), s2: step('b'), s4: step('d', false, true) })
    expect(nextSteps(o, 2).map(([id]) => id)).toEqual(['s2', 's3'])
  })
})

describe('points et niveaux', () => {
  it('20 par étape, 5 par coche liée, 100 à la fin', () => {
    expect(points([{ o: obj({ s1: step('a', true), s2: step('b', true) }) }])).toBe(40)
    expect(points([{ o: obj({ s1: step('a', true) }), linked: { done: 3, total: 10, steps: 2, habitChecks: 4 } }])).toBe(60)
    expect(points([{ o: obj({}, { finished: true }) }])).toBe(100)
  })
  it('change de niveau au seuil exact', () => {
    expect(levelOf(199)).toEqual({ index: 0, next: 200 })
    expect(levelOf(200)).toEqual({ index: 1, next: 500 })
    expect(levelOf(1400)).toEqual({ index: 4, next: undefined })
  })
})

describe('douceur et limites', () => {
  it('relance après 14 jours sans avancée, jamais un objectif fini', () => {
    expect(stalled(obj(), '2027-03-14')).toBe(false)
    expect(stalled(obj(), '2027-03-15')).toBe(true)
    expect(stalled(obj({}, { finished: true }), '2027-05-01')).toBe(false)
  })
  it('limite à trois objectifs en cours, les finis ne comptant pas', () => {
    const three = [obj(), obj(), obj()]
    expect(canActivate(three)).toBe(false)
    expect(canActivate([obj(), obj(), obj({}, { finished: true })])).toBe(true)
  })
})

const TEXT = `Mots: Calme, Joie, calme
du texte ignoré
- étape sans objectif
#* Courir | Sport | mars
- Première
-  Deuxième
# Lire | Moi
#* Trois
#* Quatre
#* Cinq`

describe('importer', () => {
  it('lit les mots, les objectifs et les étapes, et ignore le reste', () => {
    const p = parseImport(TEXT)
    expect(p.words).toEqual(['Calme', 'Joie'])
    expect(p.objectives[0]).toEqual({ name: 'Courir', domain: 'Sport', when: 'mars', active: true, steps: ['Première', 'Deuxième'] })
    expect(p.objectives[1]).toEqual({ name: 'Lire', domain: 'Moi', when: '', active: false, steps: [] })
    expect(p.objectives.map((o) => o.name)).toEqual(['Courir', 'Lire', 'Trois', 'Quatre', 'Cinq'])
  })
  it('n’ajoute pas de doublon au second collage et garde trois en cours au plus', () => {
    const p = parseImport(TEXT)
    const first = mergeImport([], [], 0, p)
    expect(first.objectives.filter((o) => o.active).map((o) => o.name)).toEqual(['Courir', 'Trois', 'Quatre'])
    const again = mergeImport(first.words, first.objectives.map((o) => o.name.toUpperCase()), 3, p)
    expect(again).toEqual({ words: ['Calme', 'Joie'], objectives: [] })
  })
})

const habit = (id: string, type: Habit['type'], more: Partial<Habit> = {}): Habit => ({
  id, type, nom: id, emoji: '🎯', color: 'sage', categoryId: '', owner: 'alex', reminder: false, createdAt: '2026-12-01', ...more,
})

describe('lien vers Habitudes', () => {
  it('compte le compteur de l’objectif et les coches liées depuis 2027', () => {
    const goal = habit('g', 'goal', { cible: 10 })
    const run = habit('h', 'daily', { objectifId: 'g' })
    const manual = { h: { '2026-12-31': { alex: 1 }, '2027-01-02': { alex: 1 }, '2027-01-03': { antoine: 1 } } }
    const shown = { ...manual, g: { '2027-01-02': { alex: 4, antoine: 9 } } }
    expect(habitLink(goal, [goal, run], shown, manual, 'alex')).toEqual({ done: 4, total: 10, steps: 0, habitChecks: 1, lastOn: '2027-01-02' })
  })
  it('compte les étapes d’un objectif sans compteur', () => {
    const goal = habit('g', 'goal', {
      etapes: { a: { nom: 'x', fait: '2027-02-01' }, b: { nom: 'y', fait: '' }, c: { nom: 'z', fait: '2027-02-02', retire: true } },
    })
    expect(habitLink(goal, [goal], {}, {}, 'alex')).toEqual({ done: 1, total: 2, steps: 1, habitChecks: 0, lastOn: '2027-02-01' })
  })
})

describe('relance d’un objectif lié', () => {
  it('tient compte de la dernière avancée de la source', () => {
    expect(stalled(obj(), '2027-04-01', '2027-03-28')).toBe(false)
    expect(stalled(obj(), '2027-04-01', '2027-03-02')).toBe(true)
  })
})

describe('mots proposés', () => {
  it('ne repropose pas un mot déjà choisi, quelle que soit la casse', () => {
    expect(suggestions([])).toContain('Audace')
    expect(suggestions(['audace'])).not.toContain('Audace')
    expect(suggestions([]).length).toBeGreaterThanOrEqual(24)
    expect(new Set(suggestions([])).size).toBe(suggestions([]).length)
  })
})

describe('scène finale', () => {
  it('lit la ligne « = » comme scène finale du dernier objectif', () => {
    expect(parseImport('# A | Sport\n= Franchir la ligne\n- un pas').objectives[0]).toMatchObject({ boss: 'Franchir la ligne', steps: ['un pas'] })
  })
  it('un second collage complète la scène finale manquante, sans écraser la mienne', () => {
    const parsed = parseImport('# A\n= neuve\n# B\n= autre\n# C\n= absente de la liste')
    expect(missingBosses([obj({}, { id: '1', name: 'a' }), obj({}, { id: '2', name: 'B', boss: 'à moi' })], parsed)).toEqual([{ id: '1', boss: 'neuve' }])
  })
})
