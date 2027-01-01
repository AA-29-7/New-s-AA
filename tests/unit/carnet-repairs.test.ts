import { describe, expect, it } from 'vitest'
import { blankSteps, lisbonPrep } from '../../src/modules/carnet/data/demo'
import { canRegenerate, canRemember, memoryLine, newTrip, onsitePage, souvenirs } from '../../src/modules/carnet/logic'
import type { NotebookPage } from '../../src/modules/carnet/types'

const trip = { ...newTrip('v', 'Rome', 'both', '2026-03-01', '2026-03-05') }
const page = (index: number, extra: Partial<NotebookPage> = {}): NotebookPage => ({ index, title: '', text: '', photos: [], ...extra })

describe('souvenir préféré', () => {
  it('reste caché tant qu’un seul des deux a répondu', () => {
    const s = souvenirs({ ...trip, memories: { alex: 'Les toits' } })
    expect(s.answered).toEqual(['alex'])
    expect(s.shown).toEqual([])
    expect(memoryLine({ ...trip, memories: { alex: 'Les toits' } })).toBe('')
  })
  it('se révèle quand les deux ont répondu', () => {
    const t = { ...trip, memories: { alex: 'Les toits', antoine: 'La glace' } }
    expect(souvenirs(t).shown).toEqual([{ who: 'alex', text: 'Les toits' }, { who: 'antoine', text: 'La glace' }])
    expect(memoryLine(t)).toBe('Alex : Les toits · Antoine : La glace')
  })
  it('s’affiche tout de suite pour un voyage perso', () => {
    const t = { ...trip, owner: 'alex' as const, memories: { alex: 'Seule au musée' } }
    expect(memoryLine(t)).toBe('Seule au musée')
  })
  it('garde un ancien souvenir enregistré en un seul texte', () => {
    expect(memoryLine({ ...trip, memory: 'Ancien' })).toBe('Ancien')
  })
  it('se demande à partir du départ, à qui gère le voyage', () => {
    expect(canRemember(trip, 'alex', new Date(2026, 2, 1))).toBe(true)
    expect(canRemember(trip, 'alex', new Date(2026, 1, 28))).toBe(false)
    expect(canRemember(newTrip('i', 'Idée', 'both'), 'alex', new Date(2026, 2, 1))).toBe(false)
    expect(canRemember({ ...trip, owner: 'antoine' }, 'alex', new Date(2026, 2, 9))).toBe(false)
    expect(canRemember({ ...trip, state: 'annule' }, 'alex', new Date(2026, 2, 9))).toBe(false)
  })
})

describe('Régénérer', () => {
  it('n’est proposé que s’il y a une autre proposition à montrer', () => {
    const vols = lisbonPrep().steps.find((s) => s.id === 'vols')!
    expect(canRegenerate(vols)).toBe(true)
    vols.proposals[0].forEach((l) => (l.locked = true))
    expect(canRegenerate(vols)).toBe(false)
    for (const s of blankSteps()) expect(canRegenerate(s)).toBe(false)
    for (const s of lisbonPrep().steps.filter((s) => s.kind !== 'lines')) expect(canRegenerate(s)).toBe(false)
  })
})

describe('note du jour sur place', () => {
  it('prend la page du jour dans un carnet par jour, ou quand le carnet est vide', () => {
    expect(onsitePage({ mode: 'daily', pages: [page(2, { text: 'jour 3' })] }, 3)).toMatchObject({ index: 2, daily: true, page: { text: 'jour 3' } })
    expect(onsitePage({ mode: null, pages: [] }, 3)).toMatchObject({ index: 2, daily: true, page: undefined })
  })
  it('ne touche pas aux pages d’un carnet libre : la note du jour a la sienne', () => {
    const pages = [page(0, { text: 'libre' }), page(1), page(2, { text: 'recettes' })]
    expect(onsitePage({ mode: 'free', pages }, 3)).toMatchObject({ index: 3, daily: false, page: undefined })
    const withDay = [...pages, page(3, { text: 'aujourd’hui', day: 3 })]
    expect(onsitePage({ mode: 'free', pages: withDay }, 3)).toMatchObject({ index: 3, page: { text: 'aujourd’hui' } })
  })
  it('retrouve la note du jour après un changement de format', () => {
    const pages = [page(0, { text: 'libre' }), page(1, { text: 'jour 3', day: 3 })]
    for (const mode of ['daily', 'free', null] as const) expect(onsitePage({ mode, pages }, 3)).toMatchObject({ index: 1, page: { text: 'jour 3' } })
  })
  it('en carnet par jour, ne réécrit pas la page d’un autre jour rangée à cette place', () => {
    expect(onsitePage({ mode: 'daily', pages: [page(0, { text: 'jour 3', day: 3 })] }, 1)).toMatchObject({ index: 1, page: undefined })
  })
  it('ne convertit pas en carnet par jour des pages dont le format a été retiré', () => {
    expect(onsitePage({ mode: null, pages: [page(0, { text: 'libre' })] }, 1)).toMatchObject({ index: 1, daily: false })
  })
})
