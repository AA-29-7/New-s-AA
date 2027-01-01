import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Chip, Segment, Sticker, cx, useOnline } from '../../../shared/ui'
import { alreadySeen, titleKey } from '../logic'
import { Credits } from '../parts/Credits'
import { Result } from '../parts/Result'
import { useBobine } from '../store'
import { TmdbError, createTmdb } from '../tmdb'
import type { Details, Kind } from '../types'

const KEY: string = import.meta.env.VITE_TMDB_API_KEY?.trim() ?? ''

const DURATIONS: Record<Kind, (number | null)[]> = { movie: [null, 90, 120, 150], tv: [null, 30, 60] }

/** Durée minimale de la roue, puis de son ralentissement (même valeur que dans bobine.css). */
const SPIN_MS = 1200
const STOP_MS = 1400

/** Ce qu'on retrouve en revenant d'une fiche avec « retour ». */
interface Kept {
  mode: 'solo' | 'duo'
  kind: Kind
  maxMinutes: number | null
  genreId: number | null
  result: Details
}

type State =
  | { step: 'idle' }
  | { step: 'spinning' }
  | { step: 'stopping' }
  | { step: 'result'; title: Details }
  | { step: 'empty' }
  | { step: 'error'; reason: TmdbError['reason'] }

const reason = (e: unknown) => (e instanceof TmdbError ? e.reason : 'server')
const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms))
const stillMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function WheelScreen() {
  const tmdb = useMemo(() => createTmdb(KEY), [])
  const bobine = useBobine()
  const online = useOnline()
  const navigate = useNavigate()
  const kept = useLocation().state as Kept | null
  const [mode, setMode] = useState<'solo' | 'duo'>(kept?.mode ?? 'duo')
  const [kind, setKind] = useState<Kind>(kept?.kind ?? 'movie')
  const [maxMinutes, setMaxMinutes] = useState<number | null>(kept?.maxMinutes ?? null)
  const [genreId, setGenreId] = useState<number | null>(kept?.genreId ?? null)
  const [genres, setGenres] = useState<{ kind: Kind; list: { id: number; name: string }[] } | null>(null)
  const [genresError, setGenresError] = useState<TmdbError['reason'] | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State>(kept ? { step: 'result', title: kept.result } : { step: 'idle' })
  /** Numéro du tirage en cours : une réponse arrivée après coup est ignorée. */
  const run = useRef(0)
  useEffect(() => () => void run.current++, [])

  useEffect(() => {
    if (!KEY || !online) return
    let current = true
    setGenresError(null)
    tmdb.genres(kind).then(
      (list) => current && setGenres({ kind, list }),
      (e) => current && setGenresError(reason(e)),
    )
    return () => {
      current = false
    }
  }, [tmdb, kind, online, attempt])

  const busy = state.step === 'spinning' || state.step === 'stopping'
  const badKey = !KEY || genresError === 'key' || (state.step === 'error' && state.reason === 'key')

  async function draw() {
    const id = ++run.current
    const still = stillMotion()
    const live = () => id === run.current
    setState({ step: 'spinning' })
    window.scrollTo({ top: 0 })
    let next: State
    try {
      const [title] = await Promise.all([
        tmdb
          .draw({ kind, maxMinutes, genreId })
          .then((t) => (t ? tmdb.details(t.kind, t.tmdbId) : null)),
        still ? null : wait(SPIN_MS),
      ])
      next = title ? { step: 'result', title } : { step: 'empty' }
    } catch (e) {
      next = { step: 'error', reason: reason(e) }
    }
    if (!live()) return
    if (next.step === 'result' && !still) {
      setState({ step: 'stopping' })
      await wait(STOP_MS)
      if (!live()) return
    }
    setState(next)
  }

  function chooseKind(value: Kind) {
    setKind(value)
    setMaxMinutes(null)
    setGenreId(null)
    setState({ step: 'idle' })
  }

  const filter = (apply: () => void) => {
    apply()
    setState({ step: 'idle' })
  }

  const result = state.step === 'result' ? state.title : null

  return (
    <div className="page bobine">
      <header className="page__head">
        <Link to="/" className="link-btn link-btn--soft">
          ‹ Le QG
        </Link>
        <h1 className="screen-title">Bobine</h1>
      </header>

      {!online && (
        <p className="banner" role="status">
          Hors connexion : la roue a besoin du réseau.
        </p>
      )}
      {badKey && (
        <p className="banner" role="alert">
          La clé TMDb est absente ou refusée : la roue ne peut pas tourner. Le reste du QG fonctionne.
        </p>
      )}

      <Segment
        label="Qui regarde"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'solo', label: 'Seul' },
          { value: 'duo', label: 'À deux' },
        ]}
      />

      {result ? (
        <>
          <button type="button" className="link-btn link-btn--soft bobine__back" onClick={() => setState({ step: 'idle' })}>
            ‹ Retour à la roue
          </button>
          <Result
            key={titleKey(result.kind, result.tmdbId)}
            title={result}
            seen={alreadySeen(bobine.ratings, titleKey(result.kind, result.tmdbId), mode, bobine.me)}
            bobine={bobine}
            online={online}
            onReroll={() => void draw()}
            onWatch={() => {
              bobine.rate(result, { chosenAt: Date.now() })
              navigate('/bobine', { replace: true, state: { mode, kind, maxMinutes, genreId, result } satisfies Kept })
              navigate(`/bobine/titre/${result.kind}/${result.tmdbId}`)
            }}
          />
        </>
      ) : (
        <>
          <Segment
            label="Film ou série"
            value={kind}
            onChange={chooseKind}
            options={[
              { value: 'movie', label: 'Film', disabled: busy },
              { value: 'tv', label: 'Série', disabled: busy },
            ]}
          />

          <div className="bobine__stage">
            <div className="bobine__wheelbox" aria-hidden="true">
              <div className={cx('bobine__wheel', busy && `bobine__wheel--${state.step}`)} />
              <span className="bobine__hub">
                <Sticker emoji="🎬" color="surface" size={56} />
              </span>
              <span className="bobine__pointer" />
            </div>
            <div role="status">
              {state.step === 'empty' && (
                <p className="bobine__message">Rien avec ces filtres. Essaie une autre durée ou un autre genre.</p>
              )}
              {state.step === 'error' && state.reason !== 'key' && (
                <div className="bobine__message">
                  <p>{state.reason === 'offline' ? 'Impossible de joindre TMDb. Vérifie ta connexion.' : 'TMDb ne répond pas pour le moment.'}</p>
                  <button type="button" className="btn btn--secondary" disabled={!online} onClick={() => void draw()}>
                    Réessayer
                  </button>
                </div>
              )}
            </div>
            <button type="button" className="btn btn--primary btn--block" disabled={busy || !online || badKey} onClick={() => void draw()}>
              {busy ? 'La roue tourne…' : 'Lancer la roue'}
            </button>
          </div>

          <fieldset className="card bobine__filters" disabled={busy}>
            <legend className="visually-hidden">Filtres</legend>
            <h2 className="eyebrow">{kind === 'movie' ? 'Durée maximum' : 'Durée maximum par épisode'}</h2>
            <div className="chips chips--wrap" role="group" aria-label="Durée">
              {DURATIONS[kind].map((d) => (
                <Chip key={d ?? 0} className="chip--sunken" active={maxMinutes === d} onClick={() => filter(() => setMaxMinutes(d))}>
                  {d === null ? 'Peu importe' : `${d} min`}
                </Chip>
              ))}
            </div>
            <h2 className="eyebrow">Genre</h2>
            <div className="chips chips--wrap" role="group" aria-label="Genre">
              <Chip className="chip--sunken" active={genreId === null} onClick={() => filter(() => setGenreId(null))}>
                Peu importe
              </Chip>
              {genres?.kind === kind &&
                genres.list.map((g) => (
                  <Chip key={g.id} className="chip--sunken" active={genreId === g.id} onClick={() => filter(() => setGenreId(g.id))}>
                    {g.name}
                  </Chip>
                ))}
            </div>
            {genresError && genresError !== 'key' && genres?.kind !== kind && (
              <button type="button" className="btn btn--text" onClick={() => setAttempt((n) => n + 1)}>
                Genres indisponibles. Réessayer
              </button>
            )}
          </fieldset>
        </>
      )}

      <Credits />
    </div>
  )
}
