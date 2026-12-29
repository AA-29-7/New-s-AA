import { describe, expect, it } from 'vitest'
import { canPrepare, newTrip } from '../../src/modules/carnet/logic'
import { stepPath, tripPath } from '../../src/modules/carnet/paths'
import { pickSection, tripSections } from '../../src/modules/carnet/sections'

const today = new Date(2026, 11, 29)
const futur = newTrip('a', 'Oslo', 'both', '2027-03-25', '2027-04-02')
const jourJ = newTrip('b', 'Rome', 'both', '2026-12-29', '2027-01-02')
const idee = newTrip('c', 'Japon', 'both')
const passe = newTrip('d', 'Porto', 'both', '2025-01-01', '2025-01-03')

describe('préparer depuis la fiche voyage', () => {
  it('adresses', () => {
    expect(tripPath('a')).toBe('/carnet/voyages/a')
    expect(tripPath('a', 'prep')).toBe('/carnet/voyages/a?section=prep')
    expect(stepPath('a', 'vols')).toBe('/carnet/voyages/a/preparer/vols')
  })
  it('qui se prépare', () => {
    expect([futur, jourJ, idee, passe].map((t) => canPrepare(t, today, 'alex'))).toEqual([true, true, true, false])
    expect(canPrepare({ ...futur, state: 'archive' }, today, 'alex')).toBe(false)
    expect(canPrepare({ ...futur, state: 'annule' }, today, 'alex')).toBe(false)
    expect(canPrepare({ ...futur, owner: 'antoine' }, today, 'alex')).toBe(false)
  })
  it('section par défaut', () => {
    expect(pickSection(null, futur, true, today)).toBe('prep')
    expect(pickSection(null, idee, true, today)).toBe('prep')
    expect(pickSection(null, jourJ, true, today)).toBe('dep')
    expect(pickSection(null, passe, false, today)).toBe('dep')
  })
  it('section demandée', () => {
    expect(pickSection('souv', futur, true, today)).toBe('souv')
    expect(pickSection('prep', jourJ, true, today)).toBe('prep')
    expect(pickSection('prep', passe, false, today)).toBe('dep')
    expect(pickSection('nimporte', futur, true, today)).toBe('prep')
  })
  it('puces', () => {
    expect(tripSections(true).map((s) => s.label)).toEqual(['Préparation', 'Dépenses', 'Itinéraire', 'Souvenirs'])
    expect(tripSections(false).map((s) => s.id)).toEqual(['dep', 'itin', 'souv'])
  })
})
