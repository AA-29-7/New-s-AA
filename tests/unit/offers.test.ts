import { describe, expect, it } from 'vitest'
import { offersPrompt, parseOffers, safeUrl, searchLinks } from '../../src/modules/carnet/offers'

const answer = `Voici les offres :
\`\`\`json
[
  {"destination":"Porto, Portugal","type":"Vol","dates":"11 – 14 mars 2027","price":189,"per":"A/R pour deux","why":"Vol direct","link":"https://example.com/x","transport":"Avion","hours":2,"temp":17,"nights":3,"themes":["Culture"],"zone":"Europe"},
  {"destination":"Baie de Somme","price":null},
  {"price":12},
  {"destination":"Piège","link":"javascript:alert(1)"}
]
\`\`\``

describe('offres importées', () => {
  it('lit la réponse de Claude, complète les champs et écarte les lignes sans destination', () => {
    const { offers, rejected } = parseOffers(answer, 1000)
    expect(offers.map((o) => o.destination)).toEqual(['Porto, Portugal', 'Baie de Somme', 'Piège'])
    expect(rejected).toBe(1)
    expect(offers[0]).toMatchObject({ id: 1000, type: 'Vol', price: 189, nights: 3, zones: ['Europe'], link: 'https://example.com/x' })
    expect(offers[0].shortcuts).toContain('wkvisite')
    expect(offers[1]).toMatchObject({ type: 'Idée', price: null, transport: 'Avion', themes: [], per: 'Idée sans prix' })
    expect(offers[2].link).toBeUndefined()
  })
  it('refuse lisiblement une réponse qui n’est pas une liste', () => {
    expect(() => parseOffers('désolé, rien trouvé', 1)).toThrow('Aucune liste d’offres')
    expect(() => parseOffers('[1, 2,', 1)).toThrow('Aucune liste d’offres')
  })
  it('demande des offres à partir de la ville de départ', () => {
    const prompt = offersPrompt('Nantes', 'un week-end au soleil', new Date(2026, 11, 28))
    expect(prompt).toContain('Nantes')
    expect(prompt).toContain('un week-end au soleil')
    expect(prompt).toContain('28 décembre 2026')
    expect(prompt).toContain('JSON')
  })
  it('n’accepte que des liens http(s)', () => {
    expect(safeUrl('https://a.fr/b')).toBe('https://a.fr/b')
    expect(safeUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeUrl('n’importe quoi')).toBeUndefined()
  })
  it('prépare des recherches pré-remplies avec les dates', () => {
    const links = searchLinks('New York', '2027-03-25', '2027-04-02', 'Paris')
    expect(links.map((l) => l.label)).toEqual(['Vols', 'Hôtels', 'Trains', 'Carte'])
    expect(links[0].url).toContain('Paris')
    expect(links[0].url).toContain('2027-03-25')
    expect(links[1].url).toContain('checkin=2027-03-25')
    expect(links[1].url).toContain('ss=New%20York')
    expect(searchLinks('Oslo', '', '', 'Paris')[1].url).not.toContain('checkin')
  })
})
