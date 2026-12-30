import { describe, expect, it } from 'vitest'
import { BASE_MOODS, QUESTIONS, allMoods, dayFromParam, isWritten, monthGrid, newMood, pagesByDate, questionFor, shownDate, streak, textsLocked, toggleStars } from '../../src/modules/journal/logic'

const doc = (id: string, extra = {}) => ({ id, hid: 'foyer', ownerId: 'u', visibility: 'private' as const, ...extra })

describe('pages', () => {
  it('lit la date dans l’identifiant et ignore le document des humeurs', () => {
    const pages = pagesByDate([doc('u_2026-12-29', { moods: ['serein'] }), doc('u_humeurs', { custom: {} })], 'u')
    expect(Object.keys(pages)).toEqual(['2026-12-29'])
    expect(pages['2026-12-29']).toEqual({ date: '2026-12-29', moods: ['serein'], proud: '', story: '', stars: 0 })
  })
  it('une page vidée ne compte pas', () => {
    expect(isWritten({ date: 'd', moods: [], proud: '  ', story: '' })).toBe(false)
    expect(isWritten({ date: 'd', moods: ['bof'], proud: '', story: '' })).toBe(true)
    expect(isWritten(undefined)).toBe(false)
  })
})

describe('série', () => {
  const tue = new Date(2026, 11, 29)
  const s = (...d: string[]) => new Set(d.map((x) => `2026-12-${x}`))
  it('compte les jours écrits', () => expect(streak(s('27', '28', '29'), tue)).toBe(3))
  it('aujourd’hui vide ne casse rien', () => expect(streak(s('27', '28'), tue)).toBe(2))
  it('un joker par semaine', () => expect(streak(s('27', '29'), tue)).toBe(2))
  it('deux oublis la même semaine coupent', () => expect(streak(s('28', '31'), new Date(2026, 11, 31))).toBe(1))
  it('le joker repart chaque lundi', () => expect(streak(s('26', '29'), tue)).toBe(2))
  it('rien d’écrit : zéro', () => expect(streak(new Set(), tue)).toBe(0))
})

describe('humeurs ajoutées', () => {
  it('huit humeurs de base', () => expect(BASE_MOODS).toHaveLength(8))
  it('accepte un mot et un émoji', () =>
    expect(newMood(' Apaisé ', '🌿', 'sage', BASE_MOODS)).toEqual({ emoji: '🌿', label: 'Apaisé', color: 'sage' }))
  it.each([['', '🌿'], ['zen', ' '], ['SEREIN', '🌿']])('refuse « %s » « %s »', (label, emoji) =>
    expect(newMood(label, emoji, 'sage', BASE_MOODS)).toBeNull())
  it('une humeur retirée reste connue', () => {
    const list = allMoods({ m1: { emoji: '🌿', label: 'zen', color: 'sage', hidden: true } })
    expect(list.find((m) => m.id === 'm1')?.hidden).toBe(true)
  })
})

describe('calendrier et question', () => {
  it('décembre 2026 commence un mardi', () => {
    const g = monthGrid(new Date(2026, 11, 1))
    expect(g.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(g).toHaveLength(32)
  })
  it('même question toute la journée, « une autre » change', () => {
    expect(questionFor('2026-12-29', 0)).toBe(questionFor('2026-12-29', 0))
    expect(questionFor('2026-12-29', 1)).not.toBe(questionFor('2026-12-29', 0))
    expect(questionFor('2026-12-29', QUESTIONS.length)).toBe(questionFor('2026-12-29', 0))
  })
  it.each(['2026-12-30', '2026-02-30', 'abc', undefined])('adresse refusée : %s', (p) =>
    expect(dayFromParam(p, '2026-12-29')).toBeNull())
  it('jour passé accepté', () => expect(dayFromParam('2026-12-01', '2026-12-29')).toBe('2026-12-01'))
})

describe('ne rien écraser', () => {
  it('textes en lecture seule tant que le serveur n’a pas confirmé, si le réseau est là', () => {
    expect(textsLocked(false, true)).toBe(true)
    expect(textsLocked(true, true)).toBe(false)
  })
  it('hors connexion, on peut écrire', () => expect(textsLocked(false, false)).toBe(false))
})

describe('minuit', () => {
  it('garde le jour affiché pendant qu’on écrit', () => expect(shownDate('2026-12-29', '2026-12-30', true)).toBe('2026-12-29'))
  it('passe au nouveau jour ensuite', () => expect(shownDate('2026-12-29', '2026-12-30', false)).toBe('2026-12-30'))
})

describe('étoiles de la fierté', () => {
  it('toucher une étoile colorie jusqu’à elle', () => expect(toggleStars(0, 2)).toBe(2))
  it('retoucher la même les efface', () => expect(toggleStars(2, 2)).toBe(0))
  it('sans note : zéro', () => expect(pagesByDate([doc('u_2026-12-30')], 'u')['2026-12-30']?.stars).toBe(0))
})
