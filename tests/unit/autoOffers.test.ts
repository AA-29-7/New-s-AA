import { describe, expect, it } from 'vitest'
import { KEEP_MS, planImport, type StoredOffer } from '../../src/modules/carnet/autoOffers'

const NOW = 1_800_000_000_000
const row = (destination: string, extra = {}) => ({ destination, price: 100, link: 'https://a.fr', ...extra })
const run = (rows: unknown, existing: StoredOffer[] = [], saved: number[] = [], dismissed: number[] = []) =>
  planImport(JSON.stringify(rows), existing, { saved, dismissed }, NOW)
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
  it('masque l’offre périmée écartée : plus visible pour personne, jamais rajoutée', () => {
    const plan = run([row('D1'), row('D2')], [old(1), old(2, { hidden: true })], [], [1, 2])
    expect(plan).toMatchObject({ remove: [], hide: ['1'], add: [] })
  })
  it('garde visible une offre écartée par l’un et enregistrée par l’autre', () => {
    expect(run([row('Lyon')], [old(1)], [1], [1])).toMatchObject({ remove: [], hide: [] })
  })
  it('lit les nombres écrits entre guillemets', () => {
    expect(run([row('Nice', { price: '189', nights: '3', lon: '7.2', lat: '43.7' })]).add[0]).toMatchObject({ price: 189, nights: 3, lon: 7.2, lat: 43.7 })
  })
  it('traite un prix illisible comme une offre sans prix', () => {
    expect(run([row('Nice', { price: '1 200 €', per: 'pour deux' })]).add[0]).toMatchObject({ price: null, type: 'Idée', per: 'Idée sans prix' })
  })
  it('ne garde pas « Ce week-end » : la date du relevé passe vite', () => {
    expect(run([row('Nice', { when: ['Ce week-end'] })]).add[0]).toMatchObject({ when: [] })
  })
  it('n’ajoute pas plus de 10 offres par passe', () => {
    expect(run(Array.from({ length: 40 }, (_, i) => row(`V${i}`))).add).toHaveLength(10)
  })
  it('relue chaque jour, une liste de plus de 9 jours ne rajoute rien mais le ménage continue', () => {
    const plan = planImport(JSON.stringify([row('D1')]), [old(1)], { saved: [], dismissed: [] }, NOW, NOW - KEEP_MS - 1)
    expect(plan).toMatchObject({ add: [], remove: ['1'] })
  })
  it('ne prend pas la suite d’une longue liste à la relecture', () => {
    const rows = Array.from({ length: 15 }, (_, i) => row(`V${i}`))
    const first = run(rows).add
    expect(run(rows, first.map((o) => ({ ...o, id: String(o.n) }))).add).toEqual([])
  })
  it('ne touche à rien si la recherche est ratée', () => {
    for (const bad of ['', 'désolé', '[]', '[{"price":1}]']) expect(() => planImport(bad, [old(1)], { saved: [], dismissed: [] }, NOW)).toThrow()
  })
})
