import { describe, expect, it } from 'vitest'
import { dedupe, parseImport } from '../../src/modules/carnet/importer'

describe('reprise d’historique', () => {
  it('lit un export à points-virgules avec virgules décimales et anciennes catégories', () => {
    const { rows, rejected } = parseImport('Date;Libellé;Montant;Catégorie;Payé par\n12/03/2024;Dîner;"1 234,50 €";Restaurants;Antoine\n13/03/2024;Métro;4,20;Déplacement;\n;sans montant;;;', 'alex')
    expect(rows).toEqual([
      { day: '12/03/2024', label: 'Dîner', amount: 1234.5, cat: 'resto', who: 'antoine' },
      { day: '13/03/2024', label: 'Métro', amount: 4.2, cat: 'transport', who: 'alex' },
    ])
    expect(rejected).toBe(1)
  })
  it('lit un export anglais à virgules (Tricount) et des tabulations', () => {
    expect(parseImport('Title,Amount,Paid by,Date\n"Hotel, 2 nights",200.00,Alex,2024-03-12', 'antoine').rows).toEqual([
      { day: '2024-03-12', label: 'Hotel, 2 nights', amount: 200, cat: 'logement', who: 'alex' },
    ])
    expect(parseImport('libellé\tmontant\nSouvenirs\t15', 'alex').rows[0]).toMatchObject({ cat: 'shopping', amount: 15 })
  })
  it('sur un relevé bancaire, garde les débits et écarte les crédits', () => {
    const { rows, rejected } = parseImport('libelle;montant\nCarrefour;-32,10\nVirement;500', 'alex')
    expect(rows).toEqual([{ day: '', label: 'Carrefour', amount: 32.1, cat: 'courses', who: 'alex' }])
    expect(rejected).toBe(1)
  })
  it('lit la liste JSON rendue par Claude', () => {
    const { rows } = parseImport('```json\n[{"label":"Musée","amount":18,"who":"commun","category":"activités"}]\n```', 'alex')
    expect(rows).toEqual([{ day: '', label: 'Musée', amount: 18, cat: 'activites', who: 'commun' }])
  })
  it('refuse lisiblement un texte sans colonne de montant', () => {
    expect(() => parseImport('bonjour', 'alex')).toThrow('Montant')
    expect(() => parseImport('', 'alex')).toThrow()
  })
  it('n’ajoute pas deux fois la même dépense', () => {
    const rows = parseImport('libelle;montant\nA;1\nB;2', 'alex').rows
    expect(dedupe(rows, [{ day: '', label: 'A', amount: 1 }]).map((r) => r.label)).toEqual(['B'])
  })
})
