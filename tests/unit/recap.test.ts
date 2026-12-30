import { describe, expect, it } from 'vitest'
import { available, entriesFor, parsePeriod, shift, until } from '../../src/modules/recap/period'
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
