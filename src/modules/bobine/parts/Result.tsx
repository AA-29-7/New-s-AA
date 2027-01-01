import { useState } from 'react'
import { Sheet, Sticker, useToast } from '../../../shared/ui'
import { filmId } from '../logic'
import type { Bobine } from '../store'
import type { Details, ListId } from '../types'

const POSTER = 'https://image.tmdb.org/t/p/w342'

function duration({ kind, minutes }: Details): string {
  if (!minutes) return 'Durée inconnue'
  const h = Math.floor(minutes / 60)
  const text = h ? `${h} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`
  return kind === 'tv' ? `${text} par épisode` : text
}

/** Le titre tiré et ce qu'on peut en faire. */
export function Result({
  title,
  seen,
  bobine,
  online,
  onReroll,
  onWatch,
}: {
  title: Details
  seen: boolean
  bobine: Bobine
  online: boolean
  onReroll: () => void
  onWatch: () => void
}) {
  const [picking, setPicking] = useState(false)
  const toast = useToast()
  // Tant que les fiches ne sont pas lues, on ignore si le titre a été vu : aucune action.
  const { loading, me } = bobine
  const lists: [ListId, string][] = [
    ['commune', 'Liste commune'],
    [me, 'Ma liste'],
  ]

  const add = (list: ListId, label: string) => {
    bobine.add(title, list)
    toast(`Ajouté : ${label.toLowerCase()}`)
    setPicking(false)
  }

  return (
    <article className="card bobine__result" aria-live="polite">
      <div className="bobine__head">
        {title.poster ? (
          <img className="bobine__poster" src={`${POSTER}${title.poster}`} alt={`Affiche de ${title.name}`} width={342} height={513} />
        ) : (
          <Sticker emoji="🎬" color="coral" size={96} rotate={-6} />
        )}
        <div className="bobine__info">
          <h2 className="bobine__name">{title.name}</h2>
          <p className="muted">{[title.year, duration(title), title.genres.join(', ')].filter(Boolean).join(' · ')}</p>
          {title.providers.length > 0 ? (
            <ul className="bobine__providers" aria-label="Disponible sur">
              {title.providers.map((p) => (
                <li key={p} className="tag">
                  {p}
                </li>
              ))}
            </ul>
          ) : (
            <p className="meta">Plateforme non précisée</p>
          )}
          {!loading && seen && <p className="tag tag--user">✓ Déjà vu</p>}
        </div>
      </div>

      <div className="bobine__actions">
        {loading ? (
          <p className="muted">Chargement de tes fiches…</p>
        ) : seen ? (
          <button type="button" className="btn btn--primary btn--block" disabled={!online} onClick={onReroll}>
            Relancer la roue
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--primary btn--block" onClick={onWatch}>
              On le regarde
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--block"
              disabled={!online}
              onClick={() => {
                // Vu un jour, on ne sait pas quand : pas de date, la série n’est pas touchée.
                bobine.rate(title, { seen: true, seenOn: null })
                onReroll()
              }}
            >
              Déjà vu, relancer
            </button>
            <button type="button" className="btn btn--outline btn--block" onClick={() => setPicking(true)}>
              Ajouter à une liste
            </button>
          </>
        )}
      </div>

      <Sheet open={picking} onClose={() => setPicking(false)} title="Ajouter à une liste">
        {lists.map(([list, label]) => {
          const there = bobine.films.some((f) => f.id === filmId(list, title.kind, title.tmdbId))
          return (
            <button key={list} type="button" className="btn btn--secondary btn--block" disabled={there} onClick={() => add(list, label)}>
              {there ? `${label} : déjà dedans` : label}
            </button>
          )
        })}
      </Sheet>
    </article>
  )
}
