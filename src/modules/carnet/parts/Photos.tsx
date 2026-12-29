import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { DraftInput, Sheet, Sticker, cssVars, cx, useToast } from '../../../shared/ui'
import { safeUrl } from '../offers'
import { MAX_PHOTOS, useCarnet, usePhotoData, useTripPhotos } from '../store'
import { orderedPins, pinId } from '../steps'
import type { Photo, Trip } from '../types'
import { Cover } from './bits'

/** Vignette : vraie photo, ou rayures pour une photo de démonstration. */
export function PhotoTile({ photo, className, onClick, children }: { photo: Photo; className?: string; onClick?: () => void; children?: ReactNode }) {
  const style = photo.data ? { backgroundImage: `url("${photo.data}")` } : undefined
  const cls = cx('phototile', !photo.data && 'cv', className)
  const color = photo.data ? undefined : (photo.color ?? 'neutral')
  return onClick ? (
    <button type="button" className={cls} data-color={color} style={style} onClick={onClick} aria-label="Ouvrir la photo">
      {children}
    </button>
  ) : (
    <span className={cls} data-color={color} style={style}>
      {children}
    </span>
  )
}

/** Ajout d'images avec les messages de limite (20 photos max, image illisible). */
export function useAddPhotos(trip: Trip) {
  const gallery = useTripPhotos(trip)
  const toast = useToast()
  return async (files: FileList | File[] | null, place?: string): Promise<string[]> => {
    if (gallery.photos.length >= MAX_PHOTOS && (files?.length ?? 0) > 0) {
      toast('20 photos max par voyage')
      return []
    }
    const { ids, skipped, failed, loading } = await gallery.add(files, place)
    if (loading) toast('Les photos se chargent, réessaie dans un instant')
    else if (skipped > 0) toast('20 photos max par voyage')
    else if (failed > 0) toast('Une image n’a pas pu être lue')
    return ids
  }
}

/** En-tête d'un voyage : la photo de couverture choisie, sinon l'emoji. Ne charge que cette photo. */
export function TripCover({ trip }: { trip: Trip }) {
  const data = usePhotoData(trip.cover)
  return data ? (
    <PhotoTile photo={{ id: trip.cover!, data }} className="tripcover tripcover--photo" />
  ) : (
    <Cover color={trip.color} emoji={trip.emoji} rotate={trip.rotate} sticker={64} className="tripcover" />
  )
}

/** Galerie d'un voyage : compteur n / 20, glisser-déposer, photo en grand. */
export function Photos({ trip, canEdit }: { trip: Trip; canEdit: boolean }) {
  const carnet = useCarnet()
  const gallery = useTripPhotos(trip)
  const add = useAddPhotos(trip)
  const input = useRef<HTMLInputElement>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const photos = gallery.photos
  const at = photos.findIndex((p) => p.id === openId)
  const open = at >= 0 ? photos[at] : null
  const toast = useToast()
  const [drive, setDrive] = useState('')
  const saveDrive = () => {
    const url = safeUrl(drive)
    if (!url) {
      toast('Colle un lien https://…')
      return
    }
    carnet.updateTrip(trip.id, { drive: url })
    setDrive('')
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    if (canEdit) void add(e.dataTransfer.files)
  }
  const remove = (p: Photo) => {
    gallery.remove(p)
    carnet.removePhotoFromPages(trip.id, p.id)
    if (trip.cover === p.id) carnet.updateTrip(trip.id, { cover: null })
    setOpenId(null)
  }

  return (
    <div
      className={cx('photos', over && 'is-over')}
      onDragOver={(e) => {
        e.preventDefault()
        if (canEdit) setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <div className="spread">
        <strong>Photos</strong>
        <span className="meta">
          {photos.length} / {MAX_PHOTOS}
        </span>
      </div>
      <div className="progress photos__bar">
        <span className="progress__fill progress__fill--ink" style={cssVars({ '--pct': photos.length / MAX_PHOTOS })} />
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { void add(e.target.files); e.target.value = '' }} />
      {gallery.loading ? (
        <div className="photos__grid" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="phototile skeleton" />
          ))}
        </div>
      ) : photos.length === 0 && !canEdit ? (
        <p className="meta">Pas encore de photo.</p>
      ) : photos.length === 0 ? (
        <div className="photos__empty">
          <Sticker emoji="📷" color="mist" size={56} rotate={-4} />
          <strong>Ajoutez vos premières photos</strong>
          <p className="meta">Moins de 20 par voyage. Glisse-les ici ou choisis-les dans ta galerie.</p>
          <button type="button" className="btn btn--primary btn--compact" onClick={() => input.current?.click()}>
            Choisir des photos
          </button>
        </div>
      ) : (
        <div className="photos__grid">
          {photos.map((p) => (
            <PhotoTile key={p.id} photo={p} onClick={() => setOpenId(p.id)} />
          ))}
          {!canEdit ? null : photos.length < MAX_PHOTOS ? (
            <button type="button" className="phototile phototile--add" onClick={() => input.current?.click()} aria-label="Ajouter des photos">
              +
            </button>
          ) : (
            <p className="meta photos__max">20 photos max par voyage</p>
          )}
        </div>
      )}
      {trip.drive ? (
        <div className="spread">
          <a className="link-btn" href={trip.drive} target="_blank" rel="noreferrer">
            Toutes les photos sur Drive ↗
          </a>
          {canEdit && (
            <button type="button" className="btn btn--text" onClick={() => carnet.updateTrip(trip.id, { drive: null })}>
              Retirer le lien
            </button>
          )}
        </div>
      ) : canEdit && (
        <details>
          <summary className="meta">Plus de 20 photos ? Ajoute un dossier Drive</summary>
          <div className="stack stack--sm">
            <a className="link-btn" href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer">
              Ouvrir Drive pour créer le dossier ↗
            </a>
            <input className="field" type="url" placeholder="Lien du dossier" value={drive} onChange={(e) => setDrive(e.target.value)} />
            <button type="button" className="btn btn--secondary" onClick={saveDrive}>
              Enregistrer le lien
            </button>
          </div>
        </details>
      )}
      <Sheet open={!!open} onClose={() => setOpenId(null)} title="Photo">
        {open && (
          <>
            {open.data ? <img className="photos__full" src={open.data} alt={open.caption ?? ''} /> : <PhotoTile photo={open} className="phototile--large" />}
            <div className="spread">
              <button type="button" className="btn btn--secondary" disabled={at === 0} onClick={() => setOpenId(photos[at - 1].id)}>
                ‹
              </button>
              <span className="meta">
                {at + 1} / {photos.length}
              </span>
              <button type="button" className="btn btn--secondary" disabled={at >= photos.length - 1} onClick={() => setOpenId(photos[at + 1].id)}>
                ›
              </button>
            </div>
            {canEdit ? (
              <>
                <DraftInput key={open.id} className="field" placeholder="Légende" value={open.caption ?? ''} onCommit={(v) => gallery.setCaption(open.id, v)} />
                {trip.pins.length > 0 && (
                  <label className="stack stack--sm">
                    <span className="meta">Lieu (facultatif)</span>
                    <select
                      className="field"
                      value={trip.pins.some((p) => pinId(p) === open.place) ? open.place! : ''}
                      onChange={(e) => gallery.setPlace(open.id, e.target.value || null)}
                    >
                      <option value="">Aucun</option>
                      {orderedPins(trip.pins).map((p) => (
                        <option key={pinId(p)} value={pinId(p)}>
                          {p[0]}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button type="button" className="btn btn--outline btn--block" onClick={() => carnet.updateTrip(trip.id, { cover: trip.cover === open.id ? null : open.id })}>
                  {trip.cover === open.id ? 'Retirer de la couverture' : 'Mettre en couverture'}
                </button>
              </>
            ) : (
              open.caption && <p className="meta">{open.caption}</p>
            )}
            {open.data && (
              <a className="btn btn--outline btn--block" href={open.data} download={`${trip.name}-${at + 1}.jpg`}>
                Télécharger
              </a>
            )}
            {canEdit && (
              <button type="button" className="btn btn--danger btn--block" onClick={() => remove(open)}>
                Supprimer la photo
              </button>
            )}
          </>
        )}
      </Sheet>
    </div>
  )
}
