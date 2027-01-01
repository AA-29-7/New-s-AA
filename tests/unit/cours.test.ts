import { describe, expect, it } from 'vitest'
import { COURS_URL, isFresh, parseCours, stamp } from '../../src/shared/cours/logic'

const at = new Date('2027-01-01T21:05:00')
const json = {
  bitcoin: { eur: 61240.4, eur_24h_change: 2.44 },
  ethereum: { eur: 2310, eur_24h_change: -1.06 },
  solana: { eur: 42.5, eur_24h_change: 4.8 },
}
const plain = (s: string) => s.replace(/\s/g, ' ')

describe('cours crypto', () => {
  it('demande les trois monnaies en euros avec la variation sur 24 h', () => {
    expect(COURS_URL).toContain('ids=bitcoin,ethereum,solana')
    expect(COURS_URL).toContain('vs_currencies=eur')
    expect(COURS_URL).toContain('include_24hr_change=true')
  })
  it('compose prix et variation à la française', () => {
    const c = parseCours(json, at)!
    expect(c.at).toBe(at.toISOString())
    expect(c.quotes.map((q) => [q.symbol, plain(q.price), plain(q.change ?? ''), q.up])).toEqual([
      ['BTC', '61 240 €', '2,4 %', true],
      ['ETH', '2 310 €', '1,1 %', false],
      ['SOL', '42,50 €', '4,8 %', true],
    ])
  })
  it('n’invente ni prix ni variation absents', () => {
    const c = parseCours({ bitcoin: { eur: 61000 }, ethereum: { eur: 'x' } }, at)!
    expect(c.quotes).toHaveLength(1)
    expect(c.quotes[0]).toMatchObject({ symbol: 'BTC', change: undefined })
  })
  it('refuse une réponse sans aucun prix', () => {
    for (const bad of [null, 'x', {}, { status: { error_code: 429 } }]) expect(parseCours(bad, at)).toBeNull()
  })
  it('fraîche pendant 5 minutes', () => {
    const c = parseCours(json, at)!
    expect(isFresh(c, new Date('2027-01-01T21:09:00'))).toBe(true)
    expect(isFresh(c, new Date('2027-01-01T21:10:00'))).toBe(false)
    expect(isFresh(null, at)).toBe(false)
  })
  it('date une valeur d’un autre jour', () => {
    const c = parseCours(json, at)!
    expect(stamp(c, new Date('2027-01-01T23:00:00'))).toBe('mis à jour 21:05')
    expect(stamp(c, new Date('2027-01-02T08:00:00'))).toBe('mis à jour le 01/01 à 21:05')
  })
})
