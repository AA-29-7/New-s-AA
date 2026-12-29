import { useRef, useState } from 'react'
import { DraftTextarea, Sheet } from '../../../shared/ui'
import { mapsUrl, pinId, withExtra } from '../steps'
import { useCarnet, useTripPhotos } from '../store'
import type { Pin, PlaceExtra, Trip } from '../types'
import { DateField } from './DateField'
import { PhotoTile, useAddPhotos } from './Photos'

export const stepDate = (date: string) => new Date(`${date}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

/** Une étape du voyage : sa date, sa note et ses photos. */
export function PlaceSheet({ trip, pin, canEdit, onClose }: { trip: Trip; pin?: Pin; canEdit: boolean; onClose: () => void }) {
  return (
    <Sheet open={!!pin} onClose={onClose} title={pin?.[0]}>
      {pin && <PlaceDetail key={pinId(pin)} trip={trip} pin={pin} canEdit={canEdit} onClose={onClose} />}
    </Sheet>
  )
}

function PlaceDetail({ trip, pin, canEdit, onClose }: { trip: Trip; pin: Pin; canEdit: boolean; onClose: () => void }) {
  const carnet = useCarnet()
  const gallery = useTripPhotos(trip)
  const add = useAddPhotos(trip)
  const input = useRef<HTMLInputElement>(null)
  const [picking, setPicking] = useState(false)
  const id = pinId(pin)
  const { date = '', note = '' } = pin[3] ?? {}
  const here = gallery.photos.filter((p) => p.place === id)
  const others = gallery.photos.filter((p) => p.place !== id)
  // La note en attente part à la fermeture : après « Retirer l'étape », elle ferait revenir l'étape.
  const removed = useRef(false)
  const save = (patch: PlaceExtra) => {
    if (!removed.current) carnet.setPins(trip.id, (pins) => withExtra(pins, id, patch))
  }

  return (
    <div className="stack stack--sm">
      {canEdit ? (
        <>
          <label className="stack stack--sm">
            <span className="meta">Date (facultative)</span>
            <DateField value={date} onChange={(d) => save({ date: d })} />
          </label>
          {date && (
            <button type="button" className="btn btn--text" onClick={() => save({ date: '' })}>
              Retirer la date
            </button>
          )}
          <DraftTextarea className="field" placeholder="Une note sur ce lieu…" aria-label="Note" value={note} onCommit={(v) => save({ note: v })} />
        </>
      ) : (
        <>
          {date && <p className="meta">{stepDate(date)}</p>}
          {note && <p>{note}</p>}
        </>
      )}
      {here.length === 0 && <p className="meta">Pas encore de photo ici.</p>}
      {here.length > 0 && (
        <div className="photos__grid">
          {here.map((p) => (
            <PhotoTile key={p.id} photo={p}>
              {canEdit && (
                <button type="button" className="nb__remove" aria-label="Détacher la photo de ce lieu" onClick={() => gallery.setPlace(p.id, null)}>
                  ✕
                </button>
              )}
            </PhotoTile>
          ))}
        </div>
      )}
      {canEdit && (
        <>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { void add(e.target.files, id); e.target.value = '' }} />
          <button type="button" className="btn btn--secondary btn--block" onClick={() => input.current?.click()}>
            📷 Ajouter des photos
          </button>
          {others.length > 0 && (
            <button type="button" className="btn btn--text" aria-expanded={picking} onClick={() => setPicking(!picking)}>
              Choisir parmi les photos du voyage
            </button>
          )}
          {picking && (
            <div className="photos__grid photos__grid--pick">
              {others.map((p) => (
                <PhotoTile key={p.id} photo={p} onClick={() => gallery.setPlace(p.id, id)} />
              ))}
            </div>
          )}
        </>
      )}
      <a className="btn btn--outline btn--block" href={mapsUrl(pin)} target="_blank" rel="noreferrer">
        Ouvrir dans Google Maps ↗
      </a>
      {canEdit && (
        <button
          type="button"
          className="btn btn--danger btn--block"
          onClick={() => {
            removed.current = true
            carnet.setPins(trip.id, (pins) => pins.filter((p) => pinId(p) !== id))
            onClose()
          }}
        >
          Retirer l’étape
        </button>
      )}
    </div>
  )
}
