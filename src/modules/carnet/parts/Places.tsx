import { useState } from 'react'
import { useToast } from '../../../shared/ui'
import { findPlace, parsePlace, placeQuery, toKml } from '../places'
import { useCarnet } from '../store'
import type { Trip } from '../types'

/** Lieux de la carte d'un voyage : ajout, retrait, export vers Google My Maps. */
export function Places({ trip, canEdit }: { trip: Trip; canEdit: boolean }) {
  const carnet = useCarnet()
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const add = async () => {
    if (!text.trim()) return
    const direct = parsePlace(text)
    const query = direct ? null : placeQuery(text)
    if (!direct && !query) {
      toast('Ce lien ne dit pas où est le lieu : tape son nom avec la ville')
      return
    }
    setBusy(true)
    const place = direct ?? (await findPlace(query!))
    setBusy(false)
    if (!place) {
      toast('Lieu introuvable : essaie son nom complet avec la ville')
      return
    }
    carnet.setPins(trip.id, [...trip.pins, [place.label, place.lon, place.lat]])
    setText('')
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([toKml(trip.name, trip.pins)], { type: 'application/vnd.google-earth.kml+xml' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${trip.name}.kml`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="stack stack--sm">
      {trip.pins.map(([label], i) => (
        <div key={`${label}-${i}`} className="row">
          <span className="row__body row__title ellipsis">
            {i + 1}. {label}
          </span>
          {canEdit && (
            <button type="button" className="arrow" aria-label={`Retirer ${label}`} onClick={() => carnet.setPins(trip.id, trip.pins.filter((_, j) => j !== i))}>
              ✕
            </button>
          )}
        </div>
      ))}
      {canEdit && (
        <>
          <input className="field" placeholder="Nom du lieu ou lien Google Maps" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className="btn btn--secondary btn--block" disabled={busy} onClick={() => void add()}>
            Ajouter le lieu
          </button>
        </>
      )}
      {trip.pins.length > 0 && (
        <button type="button" className="btn btn--text" onClick={download}>
          Exporter pour Google My Maps (.kml)
        </button>
      )}
    </div>
  )
}
