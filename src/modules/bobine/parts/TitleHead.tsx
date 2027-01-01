import type { ReactNode } from 'react'
import { Sticker } from '../../../shared/ui'
import type { Details } from '../types'

const POSTER = 'https://image.tmdb.org/t/p/w342'

function duration({ kind, minutes }: Details): string {
  if (!minutes) return 'Durée inconnue'
  const h = Math.floor(minutes / 60)
  const text = h ? `${h} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`
  return kind === 'tv' ? `${text} par épisode` : text
}

/** Affiche, nom et infos TMDb d'un titre ; sans `details`, seulement ce qui est déjà connu. */
export function TitleHead({
  name,
  poster,
  details,
  children,
}: {
  name: string
  poster: string | null
  details: Details | null
  children?: ReactNode
}) {
  return (
    <div className="bobine__head">
      {poster ? (
        <img className="bobine__poster" src={`${POSTER}${poster}`} alt={`Affiche de ${name}`} width={342} height={513} />
      ) : (
        <Sticker emoji="🎬" color="coral" size={96} rotate={-6} />
      )}
      <div className="bobine__info">
        <h2 className="bobine__name">{name}</h2>
        {details && (
          <>
            <p className="muted">{[details.year, duration(details), details.genres.join(', ')].filter(Boolean).join(' · ')}</p>
            {details.providers.length > 0 ? (
              <ul className="bobine__providers" aria-label="Disponible sur">
                {details.providers.map((p) => (
                  <li key={p} className="tag">
                    {p}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="meta">Plateforme non précisée</p>
            )}
          </>
        )}
        {children}
      </div>
    </div>
  )
}
