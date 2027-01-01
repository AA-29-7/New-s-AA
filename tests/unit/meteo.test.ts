import { describe as suite, expect, it } from 'vitest'
import { DEFAULT_PLACE, describe, forecastUrl, icon, isFresh, parseForecast, parsePlaces, pickPlace, roundCoord, searchUrl } from '../../src/shared/meteo/logic'

const at = new Date('2026-12-31T18:00:00')
const json = {
  current: { temperature_2m: 8.6, weather_code: 61 },
  daily: { time: ['2026-12-31', '2027-01-01'], temperature_2m_min: [5.2, 6.8], temperature_2m_max: [10.4, 12.1], weather_code: [61, 2] },
}
const f = parseForecast(json, DEFAULT_PLACE, at)!

suite('prévisions', () => {
  it('lit et arrondit', () => {
    expect(f).toMatchObject({ now: 9, nowCode: 61, days: [{ date: '2026-12-31', min: 5, max: 10, code: 61 }, { date: '2027-01-01', min: 7, max: 12, code: 2 }] })
  })
  it('refuse une réponse vide ou incomplète', () => {
    for (const bad of [{}, null, 'x', { current: { temperature_2m: 3, weather_code: 0 }, daily: { time: ['2026-12-31'] } }, { ...json, current: {} }]) {
      expect(parseForecast(bad, DEFAULT_PLACE, at)).toBeNull()
    }
  })
  it('compose la ligne', () => {
    expect(describe(f, '2026-12-31', new Date('2026-12-31T19:00:00'))).toEqual({ now: '9° 🌧️', tomorrow: 'demain 7° / 12° 🌤️', stale: undefined })
  })
  it('une valeur de la veille ne ment pas sur « demain »', () => {
    const next = describe(f, '2027-01-01', new Date('2027-01-01T08:00:00'))
    expect(next).toEqual({ now: '9° 🌧️', tomorrow: undefined, stale: 'au 31/12 18:00' })
    expect(describe(f, '2026-12-31', new Date('2026-12-31T23:00:00'))).toMatchObject({ now: '9° 🌧️', stale: 'au 31/12 18:00' })
  })
  it('fraîche : même lieu et moins de 3 h', () => {
    expect(isFresh(f, DEFAULT_PLACE, new Date('2026-12-31T20:00:00'))).toBe(true)
    expect(isFresh(f, DEFAULT_PLACE, new Date('2026-12-31T21:30:00'))).toBe(false)
    expect(isFresh(f, { ...DEFAULT_PLACE, lat: 45.75 }, at)).toBe(false)
    expect(isFresh(null, DEFAULT_PLACE, at)).toBe(false)
  })
  it('après minuit, la valeur de la veille n’est plus fraîche', () => {
    const late = parseForecast(json, DEFAULT_PLACE, new Date('2026-12-31T23:30:00'))
    expect(isFresh(late, DEFAULT_PLACE, new Date('2027-01-01T00:30:00'))).toBe(false)
  })
  it('demande trois jours : « demain » reste connu le lendemain et pour une ville à l’ouest', () => {
    expect(forecastUrl(DEFAULT_PLACE)).toContain('forecast_days=3')
  })
})

suite('lieu', () => {
  const city = { name: 'Lyon', lat: 45.75, lon: 4.85, chosenAt: '2026-12-02' }
  const pos = { name: 'Ma position', lat: 43.3, lon: 5.4, chosenAt: '2026-12-03' }
  it('le plus récent l’emporte, le mal formé est ignoré', () => {
    expect(pickPlace()).toEqual(DEFAULT_PLACE)
    expect(pickPlace(city, pos)).toEqual(pos)
    expect(pickPlace({ ...city, chosenAt: '2026-12-04' }, pos).name).toBe('Lyon')
    expect(pickPlace({ name: 'X', lat: 'x', lon: 1, chosenAt: '9' }, null)).toEqual(DEFAULT_PLACE)
  })
  it('arrondit à 0,05°', () => {
    expect(roundCoord(48.8412)).toBe(48.85)
    expect(roundCoord(-0.0312)).toBe(-0.05)
  })
  it('adresses et recherche', () => {
    expect(forecastUrl(DEFAULT_PLACE)).toContain('latitude=48.835&longitude=2.24')
    expect(searchUrl('Saint-Étienne & co')).toContain('name=Saint-%C3%89tienne%20%26%20co&count=5&language=fr')
    expect(parsePlaces({ results: [{ name: 'Lyon', admin1: 'Auvergne-Rhône-Alpes', country: 'France', latitude: 45.75, longitude: 4.85 }, { name: 'sans coordonnées' }] })).toEqual([
      { label: 'Lyon, Auvergne-Rhône-Alpes, France', name: 'Lyon', lat: 45.75, lon: 4.85 },
    ])
    expect(parsePlaces({})).toEqual([])
  })
  it('pictogrammes', () => {
    expect([0, 1, 3, 45, 61, 80, 73, 86, 95, 40].map(icon)).toEqual(['☀️', '🌤️', '☁️', '🌫️', '🌧️', '🌧️', '❄️', '❄️', '⛈️', '🌡️'])
  })
})
