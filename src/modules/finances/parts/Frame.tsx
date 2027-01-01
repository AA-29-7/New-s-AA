import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Lock } from '../../../shared/ui'
import { useFinances, type Finances } from '../store'

/** Cadre commun : retour au QG, rappel « privé », titre, attente des données. */
export function Frame({ title, children }: { title: string; children: (f: Finances) => ReactNode }) {
  const f = useFinances()
  return (
    <div className="page fin">
      <header className="page__head fin__head">
        <div className="spread">
          <Link to="/" className="link-btn link-btn--soft">
            ‹ Le QG
          </Link>
          <span className="meta fin__private">
            <Lock /> Privé · toi seul
          </span>
        </div>
        <h1 className="screen-title">{title}</h1>
      </header>
      {f.loading ? (
        <div className="card stack" aria-busy="true">
          <div className="skeleton skeleton--row" />
          <div className="skeleton skeleton--row" />
        </div>
      ) : f.error ? (
        <p className="banner" role="alert">
          Impossible de charger tes données.
        </p>
      ) : (
        children(f)
      )}
    </div>
  )
}
