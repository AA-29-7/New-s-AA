import { describe, expect, it } from 'vitest'
import { markerImage, mapsUrl, orderedPins, pinFromDoc, pinId, pinsFromDocs, pinToDoc, withExtra } from '../../src/modules/carnet/steps'
import type { Pin } from '../../src/modules/carnet/types'

const eiffel: Pin = ['Tour Eiffel', 2.2945, 48.8584]
const louvre: Pin = ['Louvre', 2.3376, 48.8606, { id: 'l1', date: '2027-05-03' }]
const orsay: Pin = ['Orsay', 2.3266, 48.86, { id: 'l2', date: '2027-05-04' }]

describe('étapes', () => {
  it('range les étapes datées par date, puis les autres dans l’ordre de saisie', () => {
    expect(orderedPins([eiffel, orsay, louvre]).map((p) => p[0])).toEqual(['Louvre', 'Orsay', 'Tour Eiffel'])
  })
  it('donne à un ancien repère un identifiant qui survit à une modification', () => {
    const id = pinId(eiffel)
    const [edited] = withExtra([eiffel], id, { note: 'Au sommet' })
    expect(edited[3]).toEqual({ id, note: 'Au sommet' })
    expect(pinId(edited)).toBe(id)
  })
  it('retire un champ vidé, sans toucher aux autres repères', () => {
    const [a, b] = withExtra([louvre, orsay], 'l1', { date: '' })
    expect(a[3]).toEqual({ id: 'l1' })
    expect(b).toBe(orsay)
  })
  it('s’enregistre sans valeur indéfinie et se relit, y compris un ancien document', () => {
    expect(pinToDoc(eiffel)).toStrictEqual({ label: 'Tour Eiffel', lon: 2.2945, lat: 48.8584 })
    expect(pinFromDoc(pinToDoc(louvre))).toEqual(louvre)
    expect(pinFromDoc({ label: 'A', lon: 1, lat: 2 })).toStrictEqual(['A', 1, 2])
  })
  it('ouvre le lieu exact dans Google Maps', () => {
    expect(mapsUrl(eiffel)).toBe('https://www.google.com/maps/search/?api=1&query=48.8584,2.2945')
  })
  it('n’accepte comme vignette de carte qu’une image embarquée', () => {
    expect(markerImage('data:image/jpeg;base64,AAAA+/=')).toBe('data:image/jpeg;base64,AAAA+/=')
    expect(markerImage('data:image/jpeg;base64,AA");x:url("')).toBeUndefined()
    expect(markerImage('http://exemple.test/a.jpg')).toBeUndefined()
    expect(markerImage(undefined)).toBeUndefined()
  })
})

describe('deux repères au même endroit', () => {
  it('restent deux étapes distinctes, la première gardant ses photos', () => {
    const rome = { label: 'Rome', lon: 12.5, lat: 41.9 }
    const pins = pinsFromDocs([rome, { label: 'Florence', lon: 11.25, lat: 43.77 }, rome])
    expect(new Set(pins.map(pinId)).size).toBe(3)
    expect(pinId(pins[0])).toBe(pinId(['Rome', 12.5, 41.9]))
    expect(withExtra(pins, pinId(pins[2]), { note: 'retour' })[0][3]).toBeUndefined()
  })
})
