import { useState } from 'react'
import { cx, useToast } from '../../../shared/ui'
import { findPlace, parsePlace, placeQuery, toKml } from '../places'
import { orderedPins, pinId } from '../steps'
import { newId, useCarnet, useTripPhotos } from '../store'
import type { Trip } from '../types'
import { stepDate } from './PlaceSheet'

/** Étapes d'un voyage : ajout d'un lieu, liste, export vers Google My Maps. */
export function Places({ trip, canEdit, onOpen }: { trip: Trip; canEdit: boolean; onOpen: (id: string) => void }) {
  const carnet = useCarnet()
  const toast = useToast()
  const { photos } = useTripPhotos(trip)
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
    carnet.setPins(trip.id, (pins) => [...pins, [place.label, place.lon, place.lat, { id: newId('l') }]])
    setText('')
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([toKml(trip.name, orderedPins(trip.pins))], { type: 'application/vnd.google-earth.kml+xml' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${trip.name}.kml`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="stack stack--sm">
      {orderedPins(trip.pins).map((pin, i) => {
        const count = photos.filter((p) => p.place === pinId(pin)).length
        const date = pin[3]?.date
        return (
          <button key={pinId(pin)} type="button" className={cx('row step', i === 0 && 'row--first')} onClick={() => onOpen(pinId(pin))}>
            <span className="row__body row__title ellipsis">
              {i + 1}. {pin[0]}
            </span>
            <span className="meta">{[date && stepDate(date), count > 0 && `${count} photo${count > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</span>
            <span aria-hidden="true">›</span>
          </button>
        )
      })}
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
