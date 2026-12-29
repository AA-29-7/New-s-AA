import { describe, expect, it } from 'vitest'
import { countryCoord, newTrip, perDay, withDates } from '../../src/modules/carnet/logic'
import { blankSteps } from '../../src/modules/carnet/data/demo'

describe('finitions', () => {
  it('calcule la moyenne par jour', () => {
    expect(perDay(900, 9)).toBe(100)
    expect(perDay(900, 0)).toBe(0)
  })
  it('place les pays connus sur la carte', () => {
    expect(countryCoord('États-Unis')).toEqual([-98, 39])
    expect(countryCoord('Italie')).toEqual([12.5, 42.8])
    expect(countryCoord('Atlantide')).toBeNull()
  })
  it('reporte les dates du voyage dans l’étape Dates', () => {
    const dates = blankSteps().find((s) => s.id === 'dates')!
    const done = withDates(dates, newTrip('a', 'A', 'both', '2027-03-25', '2027-04-02'))
    const value = (k: string) => done.proposals[0].find((l) => l.k === k)!.v
    expect(value('Aller')).toBe('25/03/2027')
    expect(value('Retour')).toBe('02/04/2027')
    expect(value('Durée')).toBe('9 j')
    expect(done.filled).toBe(true)
    expect(withDates(dates, newTrip('a', 'A', 'both')).proposals[0][0].v).toBe('')
  })
})
