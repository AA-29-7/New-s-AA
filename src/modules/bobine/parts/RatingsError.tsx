/** Les fiches n'ont pas pu être lues : on le dit, et rien ne s'écrit par-dessus. */
export function RatingsError() {
  return (
    <p className="card muted" role="alert">
      Les fiches « vu », notes et avis ne se chargent pas : leur saisie est bloquée. Recharge l’application.
    </p>
  )
}
