/** Offres de Discover : demande à Claude, lecture de sa réponse, recherches pré-remplies. Pur. */
import type { StickerColor } from '../../shared/ui'
import type { Offer } from './types'

const TYPES: Offer['type'][] = ['Séjour', 'Train', 'Vol', 'Hôtel', 'Activité', 'Idée']
const TRANSPORTS: Offer['transport'][] = ['Avion', 'Train', 'Voiture']
const EMOJI: Record<Offer['type'], string> = { 'Séjour': '🧳', Train: '🚆', Vol: '✈️', 'Hôtel': '🛏️', 'Activité': '🎟️', 'Idée': '💡' }
const COLORS: StickerColor[] = ['coral', 'peach', 'mist', 'honey', 'mint', 'lavender', 'rose', 'sage']

/** Lien web sûr, sinon rien (jamais de `javascript:` ou autre). */
export function safeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const list = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean) : [])

/** Raccourcis de Discover déduits des caractéristiques de l'offre. */
function shortcutsOf(o: Pick<Offer, 'nights' | 'themes' | 'temp' | 'hours' | 'zones'>): string[] {
  const out: string[] = []
  const weekend = o.nights <= 3
  if (weekend && o.themes.includes('Culture')) out.push('wkvisite', 'city')
  if (weekend && (o.themes.includes('Repos') || o.themes.includes('Nature'))) out.push('wkchill')
  if (weekend && o.zones.includes('France')) out.push('wkparis')
  if (o.nights >= 5) out.push('semaine')
  if (o.temp >= 20) out.push('soleil')
  if (o.themes.includes('Nature')) out.push('nature')
  if (o.hours >= 7) out.push('long')
  return out
}

/** Lit la liste JSON rendue par Claude. Les lignes sans destination sont comptées dans `rejected`. */
export function parseOffers(answer: string, baseId: number): { offers: Offer[]; rejected: number } {
  let rows: unknown
  try {
    rows = JSON.parse(answer.slice(answer.indexOf('['), answer.lastIndexOf(']') + 1))
  } catch {
    rows = null
  }
  if (!Array.isArray(rows)) throw new Error('Aucune liste d’offres reconnue dans cette réponse.')
  const offers: Offer[] = []
  let rejected = 0
  for (const raw of rows) {
    const r = (raw ?? {}) as Record<string, unknown>
    const destination = text(r.destination)
    if (!destination) {
      rejected++
      continue
    }
    const price = typeof r.price === 'number' && r.price >= 0 ? r.price : null
    const type = TYPES.find((t) => t === r.type) ?? (price == null ? 'Idée' : 'Séjour')
    const base = {
      nights: num(r.nights, 2),
      themes: list(r.themes),
      temp: num(r.temp, 15),
      hours: num(r.hours, 3),
      zones: list(r.zones).length ? list(r.zones) : [text(r.zone) || 'Europe'],
    }
    const id = baseId + offers.length
    const lon = r.lon
    const lat = r.lat
    offers.push({
      ...base,
      id,
      type,
      emoji: EMOJI[type],
      color: COLORS[offers.length % COLORS.length],
      destination,
      dates: text(r.dates) || 'Dates à choisir',
      price,
      per: text(r.per) || (price == null ? 'Idée sans prix' : 'pour deux'),
      reading: text(r.reading),
      trip: text(r.trip),
      weather: text(r.weather),
      why: text(r.why),
      link: safeUrl(r.link),
      shortcuts: shortcutsOf(base),
      transport: TRANSPORTS.find((t) => t === r.transport) ?? 'Avion',
      when: list(r.when),
      visa: r.visa === true,
      ...(typeof lon === 'number' && typeof lat === 'number' ? { coord: [lon, lat] as [number, number] } : {}),
    })
  }
  return { offers, rejected }
}

const longDay = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Demande à copier dans Claude pour obtenir des offres réelles. */
export function offersPrompt(origin: string, wish: string, today: Date): string {
  return [
    `Nous sommes deux, au départ de ${origin}. Nous sommes le ${longDay(today)}.`,
    `Cherche sur le web des offres réelles et actuelles (vols, trains, séjours, hôtels, activités), plus quelques idées sans prix.`,
    wish.trim() ? `Notre envie : ${wish.trim()}.` : '',
    'Ne donne un prix que si tu l’as lu sur une page, avec son lien. Sinon, mets null.',
    'Réponds uniquement avec une liste JSON de 5 à 10 objets, avec ces champs : destination, type (Séjour, Train, Vol, Hôtel, Activité ou Idée), dates, price (nombre en euros pour deux, ou null), per, reading (date du relevé), trip (durée du trajet), weather, why, link, transport (Avion, Train ou Voiture), hours, temp, nights, themes (Culture, Nature, Fête, Repos), zone (France, Europe, Méditerranée ou Monde), visa (true/false), lon, lat.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** Recherches pré-remplies sur les sites de réservation : les vrais prix sont sur le site ouvert. */
export function searchLinks(destination: string, start: string, end: string, origin: string): { label: string; url: string }[] {
  const q = encodeURIComponent
  const dates = start && end
  const flights = `Flights from ${origin} to ${destination}${dates ? ` on ${start} through ${end}` : ''}`
  return [
    { label: 'Vols', url: `https://www.google.com/travel/flights?q=${q(flights)}` },
    {
      label: 'Hôtels',
      url: `https://www.booking.com/searchresults.fr.html?ss=${q(destination)}&group_adults=2${dates ? `&checkin=${start}&checkout=${end}` : ''}`,
    },
    { label: 'Trains', url: `https://www.google.com/search?q=${q(`train ${origin} ${destination}${start ? ` ${start}` : ''}`)}` },
    { label: 'Carte', url: `https://www.google.com/maps/search/?api=1&query=${q(destination)}` },
  ]
}
