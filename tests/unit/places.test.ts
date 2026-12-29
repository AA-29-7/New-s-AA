import { describe, expect, it, afterEach, vi } from 'vitest'
import { docLink, docValue, parsePlace, toKml, findPlace } from '../../src/modules/carnet/places'

describe('lieux', () => {
  it('lit un lien Google Maps complet', () => {
    expect(parsePlace('https://www.google.com/maps/place/Statue+de+la+Libert%C3%A9/@40.69,-74.05,15z/data=!3m1!4b1!3d40.6892!4d-74.0445')).toEqual({ label: 'Statue de la Liberté', lat: 40.6892, lon: -74.0445 })
    expect(parsePlace('https://maps.google.com/?q=48.8584,2.2945')).toEqual({ label: 'Lieu', lat: 48.8584, lon: 2.2945 })
    expect(parsePlace('48.8584, 2.2945')).toEqual({ label: 'Lieu', lat: 48.8584, lon: 2.2945 })
  })
  it('ne devine rien d’un nom, d’un lien court ou de coordonnées impossibles', () => {
    expect(parsePlace('Tour Eiffel')).toBeNull()
    expect(parsePlace('https://maps.app.goo.gl/abc')).toBeNull()
    expect(parsePlace('95.0, 2.0')).toBeNull()
  })
  it('écrit un fichier KML pour Google My Maps, caractères spéciaux compris', () => {
    const kml = toKml('New York & co', [['<Met>', -73.96, 40.78]])
    expect(kml).toContain('<name>New York &amp; co</name>')
    expect(kml).toContain('<name>&lt;Met&gt;</name>')
    expect(kml).toContain('<coordinates>-73.96,40.78</coordinates>')
  })
})

describe('documents', () => {
  it('réunit numéro et lien, et retrouve le lien sûr', () => {
    expect(docValue(' AB12 ', 'https://a.fr/x')).toBe('AB12 · https://a.fr/x')
    expect(docValue('', '')).toBe('')
    expect(docLink('AB12 · https://a.fr/x')).toBe('https://a.fr/x')
    expect(docLink('javascript:alert(1)')).toBeUndefined()
  })
})

describe('recherche d’un lieu', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('fonctionne sans AbortSignal.timeout (iPhone avant iOS 16)', async () => {
    vi.stubGlobal('AbortSignal', class {})
    vi.stubGlobal('fetch', async () => ({ json: async () => [{ lat: '48.86', lon: '2.33' }] }))
    expect(await findPlace('Louvre')).toEqual({ label: 'Louvre', lat: 48.86, lon: 2.33 })
  })
})
