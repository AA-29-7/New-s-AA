import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useCollection } from '../../lib/data'
import { useToday } from '../../shared/lib/useToday'
import { Sticker } from '../../shared/ui'
import { usePhotoData } from '../carnet/store'
import type { PhotoDoc } from '../carnet/docs'
import { available, entriesFor, label, parsePeriod, related, shift, type Period } from './period'
import { RecapView } from './RecapView'
import { useSeen } from './seen'
import { useRecap } from './useRecap'
import './recap.css'

function Photo({ data, name }: { data: string | undefined; name: string }) {
  if (!data) return null
  return (
    <figure className="recap__photo">
      <img src={data} alt={name} />
      <figcaption>{name}</figcaption>
    </figure>
  )
}

function CoverPhoto({ id, name }: { id: string; name: string }) {
  return <Photo data={usePhotoData(id)} name={name} />
}

/** Sans couverture choisie : la première photo du voyage. */
function FirstPhoto({ tripId, name }: { tripId: string; name: string }) {
  // Une seule : chaque photo pèse jusqu'à ~900 Ko, et l'année montre tous les voyages.
  const { docs } = useCollection<PhotoDoc>('tripPhotos', { eq: { tripId }, limit: 1 })
  const first = docs.filter((d) => d.data).sort((a, b) => (a.at ?? 0) - (b.at ?? 0))[0]
  return <Photo data={first?.data} name={name} />
}

function Story({ period }: { period: Period }) {
  const navigate = useNavigate()
  const today = useToday()
  const { loading, error, cards } = useRecap(period)
  const { markSeen } = useSeen()
  const close = () => navigate('/')
  const to = (d: number) => {
    const p = shift(period, d)
    return available(p, today) ? () => navigate(`/recap/${p.key}`, { replace: true }) : undefined
  }

  const linked = related(period, today)
  const other = linked
    ? {
        label: linked.kind === 'year' ? `Voir l’année ${linked.key}` : `Voir ${label(linked).toLowerCase()}`,
        open: () => navigate(`/recap/${linked.key}`, { replace: true }),
      }
    : undefined

  if (loading || error) {
    return (
      <div className="recap recap--wait">
        <p role="status">{error ? 'Impossible de charger le récap. Recharge l’application.' : '…'}</p>
        <button type="button" className="link-btn" onClick={close}>
          Fermer
        </button>
      </div>
    )
  }
  return (
    <RecapView
      key={period.key}
      cards={cards}
      period={label(period)}
      onClose={close}
      onPrev={to(-1)}
      onNext={to(1)}
      other={other}
      onEnd={() => markSeen(period)}
      photos={(v) => (
        <div className="recap__photos">
          {v.trips.map((t) => (t.cover ? <CoverPhoto key={t.id} id={t.cover} name={t.name} /> : <FirstPhoto key={t.id} tripId={t.id} name={t.name} />))}
        </div>
      )}
    />
  )
}

export function RecapPage() {
  const period = parsePeriod(useParams().period ?? '')
  const today = useToday()
  if (!period || !available(period, today)) return <Navigate to="/" replace />
  return <Story period={period} />
}

const title = (p: Period) => {
  if (p.kind === 'year') return `Le récap ${p.key}`
  const month = label(p).split(' ')[0].toLowerCase()
  return `Le récap ${/^[ao]/.test(month) ? 'd’' : 'de '}${month}`
}

/** Cartes de l'accueil, aux dates du récap et tant qu'ils n'ont pas été vus ; ensuite, dans le profil. */
export function RecapEntry() {
  const today = useToday()
  const { isAway } = useSeen()
  return (
    <>
      {entriesFor(today)
        .filter((p) => !isAway(p))
        .map((p) => (
          <Link key={p.key} to={`/recap/${p.key}`} className="card card--md card--click recap-entry">
            <Sticker emoji={p.kind === 'year' ? '🎆' : '🎁'} color={p.kind === 'year' ? 'honey' : 'lavender'} size={40} rotate={-6} />
            <span>
              <strong>{title(p)}</strong>
              <span className="meta">Toi, l’autre, vous deux</span>
            </span>
            <span aria-hidden="true">›</span>
          </Link>
        ))}
    </>
  )
}
