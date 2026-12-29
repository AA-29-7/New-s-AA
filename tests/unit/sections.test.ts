import { describe, expect, it } from 'vitest'
import { canPrepare, newTrip, offerDraft, withPending } from '../../src/modules/carnet/logic'
import { blankPrep } from '../../src/modules/carnet/data/demo'
import { stepPath, tripPath } from '../../src/modules/carnet/paths'
import { legacyPrepPath, pickSection, tripSections } from '../../src/modules/carnet/sections'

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

describe('anciennes adresses de « Préparer »', () => {
  const trips = [passe, jourJ, futur, idee]
  const preps = { a: true, b: true, c: true, d: true }
  const to = (tripId?: string, stepId?: string, next = futur.id, has: Record<string, unknown> = preps) =>
    legacyPrepPath({ tripId, stepId, nextId: next, trips, preps: has, today, me: 'alex' })

  it('gardent le voyage et l’étape demandés', () => {
    expect(to('a', 'vols')).toBe('/carnet/voyages/a/preparer/vols')
    expect(to('supprime')).toBe('/carnet/voyages/supprime?section=prep')
  })
  it('sans voyage : le prochain, sinon le premier à préparer, sinon la liste', () => {
    expect(to()).toBe('/carnet/voyages/a?section=prep')
    expect(to(undefined, undefined, 'd')).toBe('/carnet/voyages/b?section=prep')
    expect(to(undefined, undefined, 'a', { c: true })).toBe('/carnet/voyages/c?section=prep')
    expect(to(undefined, undefined, 'a', {})).toBe('/carnet/voyages')
  })
})

describe('voyage tout juste créé', () => {
  it('est visible avant d’arriver dans la base, sans doublon ensuite', () => {
    expect(withPending([futur], { c: idee }).map((t) => t.id)).toEqual(['a', 'c'])
    const enregistre = { ...idee, name: 'Japon 2028' }
    expect(withPending([futur, enregistre], { c: idee })).toEqual([futur, enregistre])
  })
})

describe('« Préparer ce voyage » depuis une offre', () => {
  const neuve = blankPrep('d12', 'Oslo')
  const ancienne = { ...blankPrep('d12', 'Oslo'), ideal: 2000 }
  it('crée le voyage d’une ancienne préparation restée seule, sans l’écraser', () => {
    expect(offerDraft(undefined, ancienne, neuve)).toBe(ancienne)
  })
  it('part de l’offre quand il n’y a rien, et ne recrée pas un voyage', () => {
    expect(offerDraft(undefined, undefined, neuve)).toBe(neuve)
    expect(offerDraft(idee, ancienne, neuve)).toBeNull()
  })
})
