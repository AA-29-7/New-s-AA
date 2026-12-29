/** Étapes d'un voyage : un repère de la carte, avec en plus une date et une note. Pur. */
import type { PinDoc } from './docs'
import type { Pin, PlaceExtra } from './types'

/** Identifiant d'une étape ; un repère enregistré sans identifiant est reconnu à ses coordonnées. */
export const pinId = ([, lon, lat, extra]: Pin): string => extra?.id ?? `${lat.toFixed(5)},${lon.toFixed(5)}`

/** Étapes datées par date, puis les autres dans l'ordre de saisie. */
export const orderedPins = (pins: Pin[]): Pin[] => [...pins].sort((a, b) => (a[3]?.date || '9999').localeCompare(b[3]?.date || '9999'))

const filled = (extra: PlaceExtra): PlaceExtra => Object.fromEntries(Object.entries(extra).filter(([, v]) => v))

/** Modifie la date ou la note d'une étape ; un champ vidé est retiré. */
export const withExtra = (pins: Pin[], id: string, patch: PlaceExtra): Pin[] =>
  pins.map((p): Pin => (pinId(p) === id ? [p[0], p[1], p[2], filled({ ...p[3], ...patch, id })] : p))

export const pinToDoc = ([label, lon, lat, extra]: Pin): PinDoc => ({ label, lon, lat, ...filled(extra ?? {}) })

export function pinFromDoc({ label, lon, lat, ...extra }: PinDoc): Pin {
  return Object.keys(extra).length ? [label, lon, lat, extra] : [label, lon, lat]
}

export const mapsUrl = ([, lon, lat]: Pin) => `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`

/** Vignette d'un repère : elle entre dans le HTML de la carte, donc seule une image embarquée est admise. */
export const markerImage = (data?: string): string | undefined => (data && /^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(data) ? data : undefined)

/** Relit les repères d'un voyage. Deux repères au même endroit restent deux étapes ; la première garde ses photos. */
export function pinsFromDocs(docs: PinDoc[]): Pin[] {
  const seen = new Map<string, number>()
  return docs.map((doc) => {
    const pin = pinFromDoc(doc)
    const id = pinId(pin)
    const n = (seen.get(id) ?? 0) + 1
    seen.set(id, n)
    return n === 1 ? pin : [pin[0], pin[1], pin[2], { ...pin[3], id: `${id}-${n}` }]
  })
}
