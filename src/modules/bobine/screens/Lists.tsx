import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { nameOf, usePerson } from '../../../shared/person'
import { CheckCircle, OwnerDots, Segment, Sticker, useOnline, useToast } from '../../../shared/ui'
import { filmId, listFilms, seenBy, titleKey, toRate } from '../logic'
import { Credits } from '../parts/Credits'
import { Game } from '../parts/Game'
import { RatingsError } from '../parts/RatingsError'
import { useBobine } from '../store'
import { TmdbError, createTmdb } from '../tmdb'
import type { Kind, ListId, Title } from '../types'

const KEY: string = import.meta.env.VITE_TMDB_API_KEY?.trim() ?? ''
const POSTER = 'https://image.tmdb.org/t/p/w185'
/** Attente après la dernière frappe avant d'interroger TMDb. */
const TYPING_MS = 300

type Found = { query: string } & ({ titles: Title[] } | { error: TmdbError['reason'] })

const kindLabel: Record<Kind, string> = { movie: 'Film', tv: 'Série' }
const href = (t: { kind: Kind; tmdbId: number }) => `/bobine/titre/${t.kind}/${t.tmdbId}`

function Poster({ path }: { path: string | null }) {
  return path ? (
    <img className="bobine__thumb" src={`${POSTER}${path}`} alt="" width={185} height={278} loading="lazy" />
  ) : (
    <span className="bobine__thumb bobine__thumb--none">
      <Sticker emoji="🎬" color="coral" size={34} />
    </span>
  )
}

export function ListsScreen() {
  const tmdb = useMemo(() => createTmdb(KEY), [])
  const bobine = useBobine()
  const { me, other } = usePerson()
  const online = useOnline()
  const toast = useToast()
  // Onglet et filtre dans l'adresse : ils sont retrouvés en revenant d'une fiche.
  const [params, setParams] = useSearchParams()
  const asked = params.get('liste')
  const list: ListId = asked === 'alex' || asked === 'antoine' ? asked : 'commune'
  const view: 'todo' | 'seen' = params.get('vue') === 'vus' ? 'seen' : 'todo'
  const setParam = (name: string, value: string) =>
    setParams(
      (previous) => {
        previous.set(name, value)
        return previous
      },
      { replace: true },
    )
  const setList = (value: ListId) => setParam('liste', value)
  const setView = (value: 'todo' | 'seen') => setParam('vue', value === 'seen' ? 'vus' : 'a-voir')
  const [text, setText] = useState('')
  const [found, setFound] = useState<Found | null>(null)
  const [attempt, setAttempt] = useState(0)

  const readOnly = list === other
  const query = readOnly ? '' : text.trim()

  useEffect(() => {
    setFound(null)
    if (!query || !online) return
    // Le nettoyage écarte la réponse d'une recherche dépassée, même si elle arrive en dernier.
    let current = true
    const timer = window.setTimeout(() => {
      tmdb.search(query).then(
        (titles) => current && setFound({ query, titles }),
        (e) => current && setFound({ query, error: e instanceof TmdbError ? e.reason : 'server' }),
      )
    }, TYPING_MS)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [tmdb, query, online, attempt])

  const answer = found?.query === query ? found : null
  const listName = list === 'commune' ? 'la liste commune' : list === me ? 'ma liste' : `la liste de ${nameOf(other)}`
  const films = listFilms(bobine.films, bobine.ratings, list, view === 'seen')
  const pending = toRate(bobine.ratings, me)
  const mine = (key: string) => seenBy(bobine.ratings, key, me)
  const poster = (kind: Kind, tmdbId: number) =>
    bobine.films.find((f) => f.kind === kind && f.tmdbId === tmdbId)?.poster ?? null

  const check = (title: Title, seen: boolean) => {
    bobine.rate(title, { seen })
    toast(seen ? 'Marqué comme vu' : 'Marqué comme à voir')
  }

  return (
    <div className="page bobine">
      <header className="page__head">
        <Link to="/" className="link-btn link-btn--soft">
          ‹ Le QG
        </Link>
        <h1 className="screen-title">Listes</h1>
      </header>

      {!online && (
        <p className="banner" role="status">
          Hors connexion : la recherche a besoin du réseau.
        </p>
      )}

      {bobine.ratingsError && <RatingsError />}
      {!bobine.loading && !bobine.ratingsError && !query && <Game ratings={bobine.ratings} me={me} />}

      {!bobine.loading && !query && pending.length > 0 && (
        <section className="card bobine__list" aria-labelledby="bobine-pending">
          <h2 id="bobine-pending" className="eyebrow">
            À noter
          </h2>
          <ul>
            {pending.map((r, i) => {
              const path = poster(r.kind, r.tmdbId)
              return (
                <li key={titleKey(r.kind, r.tmdbId)} className={i ? 'row' : 'row row--first'}>
                  <Poster path={path} />
                  <div className="row__body">
                    <Link className="bobine__link row__title" to={href(r)}>
                      {r.name}
                    </Link>
                    <p className="meta">{kindLabel[r.kind]}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn--secondary btn--compact"
                    disabled={bobine.ratingsError}
                    aria-label={`Vu : ${r.name}`}
                    onClick={() => check({ kind: r.kind, tmdbId: r.tmdbId, name: r.name, poster: path, year: '' }, true)}
                  >
                    Vu
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <Segment
        label="Liste affichée"
        className="bobine__tabs"
        value={list}
        onChange={setList}
        options={[
          { value: 'commune', label: <><OwnerDots owner="both" /> Commune</> },
          { value: me, label: <><OwnerDots owner={me} /> Ma liste</> },
          { value: other, label: <><OwnerDots owner={other} /> {nameOf(other)}</> },
        ]}
      />

      {readOnly ? (
        <p className="meta">Lecture seule : seul {nameOf(other)} modifie sa liste.</p>
      ) : (
        <input
          type="search"
          className="field"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Chercher un titre"
          aria-label={`Chercher un film ou une série à ajouter à ${listName}`}
          enterKeyHint="search"
        />
      )}

      {query ? (
        <section className="card bobine__list" aria-label="Résultats de la recherche">
          {!online ? (
            <p className="muted">La recherche reprendra au retour du réseau.</p>
          ) : !answer ? (
            <p className="muted" role="status">
              Recherche…
            </p>
          ) : 'error' in answer ? (
            answer.error === 'key' ? (
              <p className="muted" role="alert">
                La clé TMDb est absente ou refusée : la recherche ne peut pas marcher.
              </p>
            ) : (
              <>
                <p className="muted" role="alert">
                  {answer.error === 'offline' ? 'Impossible de joindre TMDb. Vérifie ta connexion.' : 'TMDb ne répond pas pour le moment.'}
                </p>
                <button type="button" className="btn btn--secondary" onClick={() => setAttempt((n) => n + 1)}>
                  Réessayer
                </button>
              </>
            )
          ) : answer.titles.length === 0 ? (
            <p className="muted" role="status">
              Aucun résultat pour « {query} ».
            </p>
          ) : (
            <ul>
              {answer.titles.map((t, i) => {
                const there = bobine.films.some((f) => f.id === filmId(list, t.kind, t.tmdbId))
                return (
                  <li key={titleKey(t.kind, t.tmdbId)} className={i ? 'row' : 'row row--first'}>
                    <Poster path={t.poster} />
                    <div className="row__body">
                      <Link className="bobine__link row__title" to={href(t)}>
                        {t.name}
                      </Link>
                      <p className="meta">{[kindLabel[t.kind], t.year].filter(Boolean).join(' · ')}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--secondary btn--compact"
                      disabled={bobine.loading || there}
                      aria-label={there ? `${t.name} : déjà dans ${listName}` : `Ajouter ${t.name} à ${listName}`}
                      onClick={() => {
                        bobine.add(t, list)
                        toast(`Ajouté à ${listName}`)
                      }}
                    >
                      {there ? 'Dedans' : 'Ajouter'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : (
        <>
          <Segment
            size="sm"
            label="À voir ou vus"
            value={view}
            onChange={setView}
            options={[
              { value: 'todo', label: 'À voir' },
              { value: 'seen', label: 'Vus' },
            ]}
          />
          <section className="card bobine__list" aria-label={view === 'seen' ? 'Titres vus' : 'Titres à voir'}>
            {bobine.loading ? (
              <p className="muted" role="status">
                Chargement de tes listes…
              </p>
            ) : view === 'seen' && bobine.ratingsError ? (
              <p className="muted">Titres vus indisponibles.</p>
            ) : films.length === 0 ? (
              <p className="muted">
                {bobine.films.some((f) => f.list === list)
                  ? view === 'seen'
                    ? 'Rien de vu dans cette liste pour l’instant.'
                    : 'Tout est vu dans cette liste.'
                  : readOnly
                    ? `${nameOf(other)} n’a encore rien ajouté.`
                    : 'Liste vide. Cherche un titre pour l’ajouter.'}
              </p>
            ) : (
              <ul>
                {films.map((f, i) => {
                  const key = titleKey(f.kind, f.tmdbId)
                  return (
                    <li key={f.id} className={i ? 'row' : 'row row--first'}>
                      {!readOnly && (
                        <CheckCircle
                          checked={mine(key)}
                          label={`Vu : ${f.name}`}
                          person={me}
                          disabled={bobine.ratingsError}
                          onToggle={() => check(f, !mine(key))}
                        />
                      )}
                      <Poster path={f.poster} />
                      <div className="row__body">
                        <Link className="bobine__link row__title" to={href(f)}>
                          {f.name}
                        </Link>
                        <p className="meta">{[kindLabel[f.kind], f.year].filter(Boolean).join(' · ')}</p>
                        {list === 'commune' && !mine(key) && seenBy(bobine.ratings, key, other) && (
                          <p className="meta">Vu par {nameOf(other)}</p>
                        )}
                      </div>
                      {!readOnly && (
                        <button
                          type="button"
                          className="btn btn--text btn--danger"
                          aria-label={`Retirer ${f.name}`}
                          onClick={() => {
                            if (window.confirm(`Retirer « ${f.name} » de ${listName} ?`)) bobine.remove(f.id)
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <Credits />
    </div>
  )
}
