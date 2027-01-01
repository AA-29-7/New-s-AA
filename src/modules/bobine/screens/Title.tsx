import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { isoDate, parseIso } from '../../../shared/lib/dates'
import { nameOf, usePerson } from '../../../shared/person'
import { CheckCircle, DraftTextarea, cx, useOnline } from '../../../shared/ui'
import { parseTitleRoute, titleKey } from '../logic'
import { AddToList } from '../parts/AddToList'
import { Credits } from '../parts/Credits'
import { RatingsError } from '../parts/RatingsError'
import { TitleHead } from '../parts/TitleHead'
import { useBobine, type RatingPatch } from '../store'
import { TmdbError, createTmdb } from '../tmdb'
import type { Details, Kind, Rating } from '../types'

const KEY: string = import.meta.env.VITE_TMDB_API_KEY?.trim() ?? ''
const STARS = [1, 2, 3, 4, 5]

const ERRORS: Record<TmdbError['reason'], string> = {
  key: 'La clé TMDb est absente ou refusée : les détails du titre sont indisponibles.',
  offline: 'Impossible de joindre TMDb. Vérifie ta connexion.',
  server: 'TMDb ne répond pas pour le moment.',
}

const longDate = (iso: string) => parseIso(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export function TitleScreen() {
  const { kind, id } = useParams()
  const route = parseTitleRoute(kind, id)
  if (!route) return <Navigate to="/bobine" replace />
  // La clé repart de zéro d'un titre à l'autre : un avis en cours de saisie ne change pas de fiche.
  return <TitlePage key={titleKey(route.kind, route.tmdbId)} kind={route.kind} tmdbId={route.tmdbId} />
}

function TitlePage({ kind, tmdbId }: { kind: Kind; tmdbId: number }) {
  const tmdb = useMemo(() => createTmdb(KEY), [])
  const bobine = useBobine()
  const { me, other } = usePerson()
  const online = useOnline()
  const navigate = useNavigate()
  const location = useLocation()
  const [details, setDetails] = useState<Details | null>(null)
  const [error, setError] = useState<TmdbError['reason'] | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!online || details) return
    let current = true
    setError(null)
    tmdb.details(kind, tmdbId).then(
      (d) => current && setDetails(d),
      (e) => current && setError(e instanceof TmdbError ? e.reason : 'server'),
    )
    return () => {
      current = false
    }
  }, [tmdb, kind, tmdbId, online, attempt, details])

  const key = titleKey(kind, tmdbId)
  const ratings = bobine.ratings.filter((r) => titleKey(r.kind, r.tmdbId) === key)
  const mine = ratings.find((r) => r.person === me)
  const theirs = ratings.find((r) => r.person === other)
  const film = bobine.films.find((f) => titleKey(f.kind, f.tmdbId) === key)
  // Sans TMDb, le nom et l'affiche enregistrés suffisent à afficher et remplir la fiche.
  const name = details?.name || mine?.name || theirs?.name || film?.name
  const title = name
    ? { kind, tmdbId, name, poster: details?.poster ?? film?.poster ?? null, year: details?.year ?? film?.year ?? '' }
    : null

  const rate = (patch: RatingPatch) => {
    if (title) bobine.rate(title, patch)
  }

  return (
    <div className="page bobine">
      <header className="page__head">
        {location.key === 'default' ? (
          <Link to="/bobine" className="link-btn link-btn--soft">
            ‹ La roue
          </Link>
        ) : (
          <button type="button" className="link-btn link-btn--soft" onClick={() => navigate(-1)}>
            ‹ Retour
          </button>
        )}
        <h1 className="screen-title">Fiche</h1>
      </header>

      {!online && (
        <p className="banner" role="status">
          {details ? 'Hors connexion : tes modifications seront envoyées au retour du réseau.' : 'Hors connexion : les détails du titre ont besoin du réseau.'}
        </p>
      )}
      {online && error && (
        <div className="card bobine__message" role="alert">
          <p className="muted">{ERRORS[error]}</p>
          {error !== 'key' && (
            <button type="button" className="btn btn--secondary" onClick={() => setAttempt((n) => n + 1)}>
              Réessayer
            </button>
          )}
        </div>
      )}

      {!title ? (
        <p className="card muted" role="status">
          {bobine.loading || (online && !error) ? 'Chargement de la fiche…' : 'Titre indisponible pour l’instant.'}
        </p>
      ) : (
        <>
          <article className="card">
            <TitleHead name={title.name} poster={title.poster} details={details} />
          </article>

          {bobine.loading ? (
            <p className="card muted" role="status">
              Chargement de tes fiches…
            </p>
          ) : (
            <>
              {bobine.ratingsError ? (
                <RatingsError />
              ) : (
                <>
                  <MyRating rating={mine} onChange={rate} />
                  <TheirRating person={other} rating={theirs} />
                </>
              )}
              <AddToList title={title} bobine={bobine} />
            </>
          )}
        </>
      )}

      <Credits />
    </div>
  )
}

/** Ma fiche : tout est facultatif, chaque geste n'envoie que ce qu'il change. */
function MyRating({ rating, onChange }: { rating: Rating | undefined; onChange: (patch: RatingPatch) => void }) {
  const { me } = usePerson()
  const seen = rating?.seen ?? false
  const stars = rating?.stars ?? 0

  return (
    <section className="card bobine__rating" aria-labelledby="bobine-mine">
      <h2 id="bobine-mine" className="eyebrow">
        Ma fiche
      </h2>
      <div className="bobine__seen">
        <CheckCircle checked={seen} label="Déjà vu" person={me} onToggle={() => onChange({ seen: !seen })} />
        <span aria-hidden="true">Déjà vu</span>
      </div>
      {seen && (
        <label className="bobine__field">
          <span className="meta">Vu le (facultatif)</span>
          <input
            type="date"
            className="field"
            value={rating?.seenOn ?? ''}
            max={isoDate()}
            onChange={(e) => onChange({ seenOn: e.target.value || null })}
          />
        </label>
      )}
      <div className="bobine__stars" role="group" aria-label="Ma note">
        {STARS.map((n) => (
          <button
            key={n}
            type="button"
            className={cx('bobine__star', n <= stars && 'bobine__star--on')}
            data-person={me}
            aria-pressed={n === stars}
            aria-label={`${n} sur 5`}
            // Retoucher la note choisie l'efface.
            onClick={() => onChange({ stars: n === stars ? null : n })}
          >
            {n <= stars ? '★' : '☆'}
          </button>
        ))}
      </div>
      <DraftTextarea
        className="field"
        rows={4}
        value={rating?.review ?? ''}
        onCommit={(review) => onChange({ review })}
        placeholder="Mon avis"
        aria-label="Mon avis"
      />
    </section>
  )
}

/** La fiche de l'autre, en lecture seule ; il peut ne pas encore avoir de compte. */
function TheirRating({ person, rating }: { person: Rating['person']; rating: Rating | undefined }) {
  const empty = !rating || (!rating.seen && !rating.stars && !rating.review)
  return (
    <section className="card bobine__rating" aria-labelledby="bobine-theirs">
      <h2 id="bobine-theirs" className="eyebrow">
        La fiche {person === 'alex' ? 'd’Alex' : 'd’Antoine'}
      </h2>
      {empty ? (
        <p className="muted">{nameOf(person)} n’a encore rien noté.</p>
      ) : (
        <>
          {rating.seen && <p>✓ Déjà vu{rating.seenOn && ` le ${longDate(rating.seenOn)}`}</p>}
          {rating.stars && (
            <p className="bobine__score bobine__star--on" data-person={person} role="img" aria-label={`Note : ${rating.stars} sur 5`}>
              {STARS.map((n) => (n <= rating.stars! ? '★' : '☆')).join('')}
            </p>
          )}
          {rating.review && <p className="bobine__review">{rating.review}</p>}
        </>
      )}
    </section>
  )
}
