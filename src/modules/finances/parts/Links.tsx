import type { Lien } from '../types'

/** Liens importés : https seulement (contrôlé à l'import), ouverts à part. */
export function Links({ liens }: { liens: Lien[] }) {
  if (!liens.length) return null
  return (
    <ul className="fin__links">
      {liens.map((l, i) => (
        <li key={i}>
          <a className="link-btn" href={l.url} target="_blank" rel="noopener noreferrer">
            {l.texte} ↗
          </a>
        </li>
      ))}
    </ul>
  )
}
