/** Mentions obligatoires de TMDb et JustWatch. */
export function Credits() {
  return (
    <footer className="bobine__credits meta">
      <p>
        Disponibilités :{' '}
        <a href="https://www.justwatch.com" target="_blank" rel="noreferrer">
          JustWatch
        </a>
      </p>
      <p>
        Ce produit utilise l’API{' '}
        <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
          TMDB
        </a>{' '}
        mais n’est ni approuvé ni certifié par TMDB.
      </p>
    </footer>
  )
}
