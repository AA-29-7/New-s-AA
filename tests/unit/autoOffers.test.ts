import { describe, expect, it } from 'vitest'
import { KEEP_MS, planImport, type StoredOffer } from '../../src/modules/carnet/autoOffers'

const NOW = 1_800_000_000_000
const row = (destination: string, extra = {}) => ({ destination, price: 100, link: 'https://a.fr', ...extra })
const run = (rows: unknown, existing: StoredOffer[] = [], kept: number[] = []) => planImport(JSON.stringify(rows), existing, kept, NOW)
const old = (n: number, extra = {}): StoredOffer => ({ id: String(n), n, destination: `D${n}`, auto: true, foundAt: NOW - KEEP_MS - 1, ...extra })

describe('import automatique des offres', () => {
  it('ajoute les offres avec identifiant, date et marque auto', () => {
    const { add } = run([row('Porto', { lon: -8.6, lat: 41.1 }), row('Lyon')])
    expect(add.map((o) => o.n)).toEqual([NOW, NOW + 1])
    expect(add[0]).toMatchObject({ destination: 'Porto', auto: true, foundAt: NOW, lon: -8.6, lat: 41.1 })
    expect(add[0]).not.toHaveProperty('id')
    expect(add[0]).not.toHaveProperty('coord')
  })
  it('n’envoie jamais undefined', () => {
    const [o] = run([{ destination: 'Somme', price: null }]).add
    expect(Object.values(o)).not.toContain(undefined)
  })
  it('retire le prix sans lien sûr', () => {
    for (const link of [undefined, 'javascript:alert(1)']) {
      expect(run([{ destination: 'Nice', type: 'Vol', price: 90, per: 'pour deux', link }]).add[0]).toMatchObject({ price: null, type: 'Idée', per: 'Idée sans prix' })
    }
  })
  it('ignore les doublons, avec ou sans accents, et dans la même liste', () => {
    const { add } = run([row('  évora '), row('Lyon'), row('LYON')], [{ id: '1', n: 1, destination: 'Evora' }])
    expect(add.map((o) => o.destination)).toEqual(['Lyon'])
  })
  it('retire les offres automatiques périmées, pas les autres', () => {
    const existing = [old(1), old(2), old(3, { auto: undefined }), old(4, { foundAt: NOW - 1000 })]
    expect(run([row('Lyon')], existing, [2]).remove).toEqual(['1'])
  })
  it('remplace dans la même passe une offre périmée retrouvée', () => {
    const plan = run([row('D1')], [old(1)])
    expect(plan.remove).toEqual(['1'])
    expect(plan.add.map((o) => o.destination)).toEqual(['D1'])
  })
  it('ne touche à rien si la recherche est ratée', () => {
    for (const bad of ['', 'désolé', '[]', '[{"price":1}]']) expect(() => planImport(bad, [old(1)], [], NOW)).toThrow()
  })
})
