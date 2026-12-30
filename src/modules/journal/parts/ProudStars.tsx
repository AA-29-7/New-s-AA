import { toggleStars } from '../logic'

const LEVELS = ['vraiment difficile à trouver', 'il a fallu chercher', 'facile à trouver']

/** Trois étoiles à colorier selon la facilité à trouver sa fierté (3 : facile) ; pleine ou vide, pas la couleur seule. */
export function ProudStars({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
  return (
    <div className="journal__stars" role="group" aria-label="Facilité à la trouver">
      {LEVELS.map((label, i) => (
        <button
          key={label}
          type="button"
          className="journal__star"
          aria-label={`${i + 1} sur 3 : ${label}`}
          aria-pressed={i < value}
          onClick={() => onChange(toggleStars(value, i + 1))}
        >
          {i < value ? '★' : '☆'}
        </button>
      ))}
      <span className="meta">{LEVELS[value - 1] ?? 'Facile à trouver ?'}</span>
    </div>
  )
}
