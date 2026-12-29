import { searchLinks } from '../offers'

/** Liens vers les sites de réservation, déjà remplis. */
export function SearchLinks({ destination, start = '', end = '', origin }: { destination: string; start?: string; end?: string; origin: string }) {
  return (
    <div className="chips chips--wrap">
      {searchLinks(destination, start, end, origin).map((l) => (
        <a key={l.label} className="chip chip--sunken" href={l.url} target="_blank" rel="noreferrer">
          {l.label} ↗
        </a>
      ))}
    </div>
  )
}
