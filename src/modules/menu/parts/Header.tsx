import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Header({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page__head menu__head">
      <div>
        <Link to="/" className="link-btn link-btn--soft">
          ‹ Le QG
        </Link>
        <h1 className="screen-title">{title}</h1>
      </div>
      {children}
    </header>
  )
}
