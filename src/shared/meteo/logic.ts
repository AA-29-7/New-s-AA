/** Météo (Open-Meteo) : lire la réponse, choisir le lieu, composer la ligne. Fonctions pures. */
import { isoDate } from '../lib/dates'

export type Place = { name: string; lat: number; lon: number; chosenAt: string }
export const DEFAULT_PLACE: Place = { name: 'Boulogne-Billancourt', lat: 48.835, lon: 2.24, chosenAt: '' }

export type Day = { date: string; min: number; max: number; code: number }
export type Forecast = { at: string; place: string; now: number; nowCode: number; days: Day[] }

const HOURS_3 = 3 * 3600 * 1000
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const obj = (v: unknown): any => (v && typeof v === 'object' ? v : {})

const isPlace = (v: unknown): v is Place => {
  const p = obj(v)
  return typeof p.name === 'string' && num(p.lat) && num(p.lon) && typeof p.chosenAt === 'string'
}
/** Ville synchronisée ou position du téléphone : le choix le plus récent. */
export function pickPlace(synced?: unknown, local?: unknown): Place {
  const found = [synced, local].filter(isPlace).sort((a, b) => b.chosenAt.localeCompare(a.chosenAt))[0]
  return found ? { name: found.name, lat: found.lat, lon: found.lon, chosenAt: found.chosenAt } : DEFAULT_PLACE
}

/** Environ 5 km : assez pour la météo, sans donner l'adresse. */
export const roundCoord = (n: number) => Number((Math.round(n * 20) / 20).toFixed(2))

const placeKey = (p: Place) => `${p.lat},${p.lon}`

export const forecastUrl = (p: Place) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}` +
  '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=3'

export const searchUrl = (q: string) =>
  `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=fr&format=json`

export function parseForecast(json: unknown, place: Place, at: Date): Forecast | null {
  const current = obj(obj(json).current)
  const daily = obj(obj(json).daily)
  if (!num(current.temperature_2m) || !num(current.weather_code) || !Array.isArray(daily.time)) return null
  const days: Day[] = []
  for (let i = 0; i < daily.time.length; i++) {
    const date = daily.time[i]
    const min = daily.temperature_2m_min?.[i]
    const max = daily.temperature_2m_max?.[i]
    const code = daily.weather_code?.[i]
    if (typeof date === 'string' && num(min) && num(max) && num(code)) days.push({ date, min: Math.round(min), max: Math.round(max), code })
  }
  if (!days.length) return null
  return { at: at.toISOString(), place: placeKey(place), now: Math.round(current.temperature_2m), nowCode: current.weather_code, days }
}

export function parsePlaces(json: unknown): { label: string; name: string; lat: number; lon: number }[] {
  const results = obj(json).results
  if (!Array.isArray(results)) return []
  return results
    .filter((r) => typeof r?.name === 'string' && num(r.latitude) && num(r.longitude))
    .map((r) => ({ label: [r.name, r.admin1, r.country].filter(Boolean).join(', '), name: r.name, lat: r.latitude, lon: r.longitude }))
}

export function icon(code: number): string {
  if (code === 0) return '☀️'
  if (code === 1 || code === 2) return '🌤️'
  if (code === 3) return '☁️'
  if (code === 45 || code === 48) return '🌫️'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return '🌧️'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄️'
  if (code >= 95 && code <= 99) return '⛈️'
  return '🌡️'
}

const two = (n: number) => String(n).padStart(2, '0')

/** Ce que la ligne dit : la dernière valeur, datée si elle est vieille ; « demain » seulement par sa date. */
export function describe(f: Forecast, today: string, now: Date): { now?: string; tomorrow?: string; stale?: string } {
  const at = new Date(f.at)
  const old = now.getTime() - at.getTime() >= HOURS_3
  const next = new Date(`${today}T12:00:00`)
  next.setDate(next.getDate() + 1)
  const day = f.days.find((d) => d.date === isoDate(next))
  return {
    now: `${f.now}° ${icon(f.nowCode)}`,
    tomorrow: day ? `demain ${day.min}° / ${day.max}° ${icon(day.code)}` : undefined,
    stale: old ? `au ${two(at.getDate())}/${two(at.getMonth() + 1)} ${two(at.getHours())}:${two(at.getMinutes())}` : undefined,
  }
}

export const isFresh = (f: Forecast | null, place: Place, now: Date): boolean =>
  !!f && f.place === placeKey(place) && now.getTime() - new Date(f.at).getTime() < HOURS_3 && isoDate(new Date(f.at)) === isoDate(now)

/** Vrai si la prévision gardée est bien celle de ce lieu. */
export const isFor = (f: Forecast | null, place: Place): f is Forecast => !!f && f.place === placeKey(place)
