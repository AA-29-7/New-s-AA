import { describe, expect, it } from 'vitest'
import { blankPrep } from '../../src/modules/carnet/data/demo'
import { claudePrompt, continentOf, importList, importResponse } from '../../src/modules/carnet/logic'
import { prepDoc, prepPatch, toPrep } from '../../src/modules/carnet/docs'

const step = (id: string) => blankPrep('v', 'Oslo').steps.find((s) => s.id === id)!

describe('préparation avec Claude', () => {
  it('reprend le voyage, les dates, le départ et les goûts dans la demande', () => {
    const prep = { ...blankPrep('v', 'Oslo'), about: { reason: 'anniversaire', pace: 'tranquille', tastes: 'musées', avoid: 'la foule' } }
    const prompt = claudePrompt(prep, step('itin'), '', { start: '2027-03-25', end: '2027-04-02', origin: 'Nantes' })
    for (const bit of ['anniversaire', 'tranquille', 'musées', 'la foule', 'Nantes', '2027-03-25', '2027-04-02', 'Jour 9']) expect(prompt).toContain(bit)
  })
  it('fonctionne sans informations sur le voyage', () => {
    expect(claudePrompt(blankPrep('v', 'Oslo'), step('dest'), '')).not.toContain('undefined')
  })
  it('demande et importe un budget par catégorie', () => {
    expect(claudePrompt(blankPrep('v', 'Oslo'), step('budget'), '')).toContain('- Hébergement :')
    const done = importResponse(step('budget'), 'Transport : 450 €\nHébergement : environ 1 200 €\nInconnu : 3')
    expect(done.budget).toMatchObject({ transport: 450, logement: 1200, resto: 0 })
    expect(done.status).toBe('ia')
  })
  it('lit une liste collée, une ligne par élément', () => {
    expect(importList('- Pull\n2. Chargeur\n\n• Gourde')).toEqual(['Pull', 'Chargeur', 'Gourde'])
  })
  it('garde les informations sur le voyage', () => {
    const before = blankPrep('v', 'Oslo')
    const about = { reason: 'r', pace: '', tastes: '', avoid: '' }
    expect(prepPatch(before, { ...before, about })).toEqual({ about })
    expect(toPrep({ id: 'v', hid: 'f', ownerId: null, visibility: 'household', ...prepDoc({ ...before, about }, 1) }).about).toEqual(about)
    expect('about' in prepDoc(before, 1) && prepDoc(before, 1).about !== undefined).toBe(false)
  })
  it('rattache un pays connu à son continent', () => {
    expect(continentOf('Italie')).toBe('Europe')
    expect(continentOf(' états-unis ')).toBe('Amérique')
    expect(continentOf('Atlantide')).toBe('')
  })
})
