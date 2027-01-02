import { Fragment } from 'react'
import { stamp } from './logic'
import { useCours } from './useCours'

export function CoursLine() {
  const cours = useCours()
  // Jamais de chiffre inventé : tant qu'on n'a rien reçu, on le dit.
  if (!cours) return <p className="home__info">Cours crypto indisponibles pour le moment.</p>
  return (
    <p className="home__info">
      {cours.quotes.map((q) => (
        // L'espace hors du <span> insécable permet de passer à la ligne entre deux cours.
        <Fragment key={q.symbol}>
          <span className="home__quote">
            {q.symbol} {q.price}
            {q.change && (
              <>
                {' '}
                <span className={q.up ? 'gain' : 'loss'}>
                  {q.up ? '▲' : '▼'} {q.change}
                </span>
              </>
            )}
            <span aria-hidden="true"> ·</span>
          </span>{' '}
        </Fragment>
      ))}
      <span className="home__quote">{stamp(cours, new Date())}</span>
    </p>
  )
}
