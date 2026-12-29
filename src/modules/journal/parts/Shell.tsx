import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Lock } from '../../../shared/ui'

/** Cadre commun aux écrans du Journal : retour, rappel « privé », titre. */
export function Shell({ back, title, aside, children }: { back: { to: string; label: string }; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="page journal">
      <header className="journal__head">
        <div className="journal__bar">
          <Link to={back.to} className="link-btn link-btn--soft">
            ‹ {back.label}
          </Link>
          {aside}
        </div>
        <span className="journal__private">
          <Lock /> Privé · toi seul
        </span>
        <h1 className="screen-title">{title}</h1>
      </header>
      {children}
    </div>
  )
}
