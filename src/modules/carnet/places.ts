/** Lieux (lien Google Maps, export KML) et documents (numéro + lien). Pur, sauf la recherche par nom. */
import { safeUrl } from './offers'
import type { Pin } from './types'

export interface Place {
  label: string
  lat: number
  lon: number
}

const PAIR = /(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/

const valid = (lat: number, lon: number) => Math.abs(lat) <= 90 && Math.abs(lon) <= 180

/** Coordonnées lues dans un lien Google Maps complet ou « latitude, longitude » ; sinon null. */
export function parsePlace(input: string): Place | null {
  let text = input.trim()
  try {
    text = decodeURIComponent(text)
  } catch {
    /* lien mal encodé : on lit tel quel */
  }
  // Un partage peut précéder le lien d'un texte : les coordonnées se lisent dans le lien.
  const url = /https?:\/\/\S+/i.exec(text)?.[0]
  // Dans un lien, `!3d…!4d…` désigne le lieu ; `@…` n'est que le centre de la vue.
  const exact = /!3d(-?[\d.]+)!4d(-?[\d.]+)/.exec(text)
  const found = exact ?? (url ? (/[?&](?:q|query|ll)=(-?[\d.]+),\s*(-?[\d.]+)/.exec(text) ?? /@(-?[\d.]+),(-?[\d.]+)/.exec(text)) : new RegExp(`^${PAIR.source}$`).exec(text))
  if (!found) return null
  const lat = Number(found[1])
  const lon = Number(found[2])
  if (!valid(lat, lon)) return null
  const name = /\/maps\/place\/([^/@]+)/.exec(text)?.[1]
  const shared = url ? text.slice(0, text.indexOf(url)).replace(/\s+/g, ' ').trim() : ''
  return { label: name ? name.replace(/\+/g, ' ') : shared || 'Lieu', lat, lon }
}

/**
 * Nom à chercher quand la saisie ne porte pas de coordonnées : le texte collé avec un lien (partage depuis
 * le téléphone), ou le nom inscrit dans un lien complet. Null pour un lien court seul, qui ne dit rien du lieu.
 */
export function placeQuery(input: string): string | null {
  const url = /https?:\/\/\S+/i.exec(input)?.[0]
  if (!url) return input.trim() || null
  const around = input.replace(/https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim()
  if (around) return around
  const inLink = /\/maps\/(?:place|search)\/([^/@?]+)/.exec(url)?.[1] ?? /[?&](?:q|query)=([^&#]+)/.exec(url)?.[1]
  if (!inLink) return null
  const name = inLink.replace(/\+/g, ' ')
  try {
    return decodeURIComponent(name).trim() || null
  } catch {
    return name.trim() || null
  }
}

/** Recherche d'un lieu par son nom dans OpenStreetMap (gratuit, sans clé). */
export async function findPlace(name: string): Promise<Place | null> {
  // Pas `AbortSignal.timeout` : absent avant iOS 16.
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 10_000)
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(name)}`, { signal: abort.signal })
    const [hit] = (await res.json()) as { lat: string; lon: string }[]
    return hit ? { label: name.trim(), lat: Number(hit.lat), lon: Number(hit.lon) } : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!)

export function toKml(name: string, pins: Pin[]): string {
  const marks = pins.map(([label, lon, lat]) => `<Placemark><name>${xml(label)}</name><Point><coordinates>${lon},${lat}</coordinates></Point></Placemark>`).join('')
  return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xml(name)}</name>${marks}</Document></kml>`
}

export const docValue = (number: string, link: string) => [number.trim(), link.trim()].filter(Boolean).join(' · ')
export const docLink = (value: string) => safeUrl(/https?:\/\/\S+/.exec(value)?.[0])
