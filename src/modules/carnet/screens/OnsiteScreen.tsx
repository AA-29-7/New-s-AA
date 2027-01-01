import { docLink } from '../places'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { usePerson } from '../../../shared/person'
import { Sheet, Sticker, cx, useOnline, useToast } from '../../../shared/ui'
import { balanceText, eur, onsiteDocuments, onsiteProgram, onsitePage, onsiteTrip, totalOf } from '../logic'
import { BASE, ScreenHead } from '../parts/common'
import { ExpenseRow } from '../parts/ExpenseRow'
import { ExpenseSheet } from '../parts/ExpenseSheet'
import { PhotoTile, useAddPhotos } from '../parts/Photos'
import { orderedPins } from '../steps'
import { TripMap } from '../parts/TripMap'
import { tripDay, useCarnet, useTripPhotos } from '../store'
import type { Expense, Trip } from '../types'

/** Ancienne adresse « /carnet/sur-place » : ouvre le prochain voyage. */
export function OnsiteRedirect() {
  const carnet = useCarnet()
  const { me } = usePerson()
  if (carnet.loading) return <div className="page carnet" aria-busy="true"><div className="skeleton tripskeleton" /></div>
  const trip = onsiteTrip(carnet.trips, new Date(), me)
  return <Navigate to={trip ? `${BASE}/voyages/${trip.id}/sur-place` : `${BASE}/voyages`} replace />
}

/** Sur place, ouvert depuis un voyage : saisie rapide, programme du jour, documents, dépenses. */
export function OnsiteScreen() {
  const { id } = useParams()
  const carnet = useCarnet()
  const { me } = usePerson()
  const trip = carnet.tripById(id)
  if (carnet.loading) return <div className="page carnet" aria-busy="true"><div className="skeleton tripskeleton" /></div>
  if (!trip) return <Navigate to={`${BASE}/voyages`} replace />
  if (trip.owner !== 'both' && trip.owner !== me) return <Navigate to={`${BASE}/voyages/${trip.id}`} replace />
  return <Onsite trip={trip} />
}

function Onsite({ trip }: { trip: Trip }) {
  const carnet = useCarnet()
  const online = useOnline()
  const toast = useToast()
  const add = useAddPhotos(trip)
  const [adding, setAdding] = useState(false)
  const [souv, setSouv] = useState(false)
  const [editing, setEditing] = useState<Expense>()
  const day = tripDay(trip)
  const prep = carnet.state.preps[trip.id]
  const program = onsiteProgram(prep, day)
  const documents = onsiteDocuments(prep)
  const expenses = carnet.expensesOf(trip)
  const photos = useTripPhotos(trip).photos
  const nb = carnet.notebookOf(trip.id)
  const today = onsitePage(nb, day ?? 1)
  const [note, setNote] = useState('')

  const openSouv = () => {
    setNote(today.page?.text ?? '')
    setSouv(true)
  }
  const saveNote = () => {
    // Rien à écrire : on ne crée pas de page vide.
    if (!note.trim() && !today.page) return setSouv(false)
    if (!nb.mode && today.daily) carnet.setNotebookMode(trip.id, 'daily')
    // Le jour est toujours noté : la page se retrouve même après un changement de format.
    const fresh = { day: day ?? 1, ...(!today.daily && !today.page ? { title: `Jour ${day ?? 1}` } : {}) }
    carnet.savePage(trip.id, today.index, { ...fresh, text: note }, today.page)
    toast(online ? 'Note du jour enregistrée' : 'Note gardée · en attente d’envoi')
    setSouv(false)
  }

  return (
    <div className="page carnet">
      <Link to={`${BASE}/voyages/${trip.id}`} className="link-btn link-btn--soft">
        ‹ {trip.name}
      </Link>
      <ScreenHead eyebrow={`${trip.name} · Jour ${day ?? 1}`} title="Sur place" action={<span className={cx('sync sync--chip')} data-offline={!online}>{online ? 'Synchronisé' : 'Hors connexion'}</span>} />
      {!day && <p className="inset meta">Aperçu : ce mode s'active tout seul le jour du départ.</p>}
      {!online && <p className="banner">Tout reste consultable. Tes dépenses et notes partiront au retour du réseau.</p>}

      <div className="quick">
        <button type="button" className="card card--md card--click quick__tile" onClick={() => setAdding(true)}>
          <Sticker emoji="💶" color="sage" size={44} rotate={-4} />
          <strong>Dépense</strong>
        </button>
        <button type="button" className="card card--md card--click quick__tile" onClick={openSouv}>
          <Sticker emoji="📖" color="lavender" size={44} rotate={3} />
          <strong>Souvenirs</strong>
        </button>
      </div>

      <div className="grid-auto carnet__grid">
        <section className="card csection">
          <div className="eyebrow">Programme du jour</div>
          <div>
            {program.length === 0 && <p className="muted">Rien de prévu. Remplis l'étape Itinéraire dans la préparation du voyage.</p>}
            {program.map((v, i) => (
              <div key={i} className={cx('row', i === 0 && 'row--first')}>
                <span className="row__body">{v}</span>
              </div>
            ))}
          </div>
        </section>
        {trip.pins.length > 0 && (
          <section className="card csection">
            <div className="eyebrow">Carte du voyage</div>
            <TripMap pins={orderedPins(trip.pins).map(([label, lon, lat], i) => ({ label, lon, lat, n: i + 1 }))} height={220} />
          </section>
        )}
        <section className="card csection">
          <div className="spread">
            <span className="eyebrow">Réservations et documents</span>
            <strong className="okline">Hors ligne ✓</strong>
          </div>
          <div>
            {documents.length === 0 && <p className="muted">Aucun document noté. Ajoute-les à l'étape Documents.</p>}
            {documents.map((d, i) => (
              <div key={d.label} className={cx('row', i === 0 && 'row--first')}>
                <span className="row__body row__title">{d.label}</span>
                {docLink(d.value) ? (
                  <a className="link-btn" href={docLink(d.value)} target="_blank" rel="noreferrer">
                    {d.value.split(' · ')[0].startsWith('http') ? 'Ouvrir ↗' : `${d.value.split(' · ')[0]} ↗`}
                  </a>
                ) : (
                  <span className="meta">{d.value}</span>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="card csection">
          <div className="spread">
            <span className="eyebrow">Dépenses du voyage</span>
            <strong className="cbig">{eur(totalOf(expenses))}</strong>
          </div>
          <div className="inset">
            <strong>{balanceText(trip, expenses)}</strong>
          </div>
          {expenses.length === 0 ? (
            <p className="muted">Rien pour l'instant. Le bouton + ajoute une dépense en deux gestes.</p>
          ) : (
            <div>
              {[...expenses].reverse().map((e, i) => (
                <ExpenseRow key={e.id} expense={e} first={i === 0} offline={!online} onEdit={() => setEditing(e)} />
              ))}
            </div>
          )}
        </section>
      </div>

      <button type="button" className="fab" onClick={() => setAdding(true)} aria-label="Ajouter une dépense">
        +
      </button>
      <ExpenseSheet trip={trip} open={adding} onClose={() => setAdding(false)} />
      <ExpenseSheet trip={trip} expense={editing} open={!!editing} onClose={() => setEditing(undefined)} />
      <Sheet open={souv} onClose={() => setSouv(false)} title="Souvenirs du jour">
        <textarea className="field" placeholder="Une note sur ta journée…" value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="button" className="btn btn--primary btn--block" onClick={saveNote}>
          Enregistrer
        </button>
        <div className="photos__grid">
          {photos.map((p) => (
            <PhotoTile key={p.id} photo={p} />
          ))}
        </div>
        <label className="btn btn--secondary btn--block">
          📷 Ajouter des photos
          <input type="file" accept="image/*" multiple hidden onChange={(e) => { void add(e.target.files); e.target.value = '' }} />
        </label>
        <Link to={`${BASE}/voyages/${trip.id}?section=souv`} state={{ from: 'onsite' }} className="link-btn link-btn--soft" onClick={() => setSouv(false)}>
          Ouvrir dans Voyages ›
        </Link>
      </Sheet>
    </div>
  )
}
