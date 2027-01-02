import type { Bobine } from '../store'
import type { Details } from '../types'
import { AddToList } from './AddToList'
import { RatingsError } from './RatingsError'
import { TitleHead } from './TitleHead'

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
  // Tant que les fiches ne sont pas lues, on ignore si le titre a été vu : aucune action.
  const { loading, ratingsError } = bobine

  return (
    <article className="card bobine__result" aria-live="polite">
      <TitleHead name={title.name} poster={title.poster} details={title}>
        {!loading && seen && <p className="tag tag--user">✓ Déjà vu</p>}
      </TitleHead>

      {ratingsError && <RatingsError />}

      <div className="bobine__actions">
        {loading ? (
          <p className="muted">Chargement de tes fiches…</p>
        ) : seen ? (
          <>
            <button type="button" className="btn btn--primary btn--block" disabled={!online} onClick={onReroll}>
              Relancer la roue
            </button>
            {/* Revoir un titre reste permis. */}
            <button type="button" className="btn btn--secondary btn--block" onClick={onWatch}>
              On le regarde
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn--primary btn--block" onClick={onWatch}>
              On le regarde
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--block"
              // Fiches illisibles : « vu sans date » effacerait une date déjà enregistrée.
              disabled={!online || ratingsError}
              onClick={() => {
                // Vu un jour, on ne sait pas quand : pas de date, la série n’est pas touchée.
                bobine.rate(title, { seen: true, seenOn: null })
                onReroll()
              }}
            >
              Déjà vu, relancer
            </button>
            <AddToList title={title} bobine={bobine} />
          </>
        )}
      </div>
    </article>
  )
}
