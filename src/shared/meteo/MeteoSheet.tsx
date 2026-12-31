import { useEffect, useRef, useState } from 'react'
import { Sheet } from '../ui'
import { parsePlaces, searchUrl } from './logic'

type Found = ReturnType<typeof parsePlaces>

/** Choisir la ville, ou prendre la position du téléphone. */
export function MeteoSheet({
  onClose,
  chooseCity,
  usePosition,
}: {
  onClose: () => void
  chooseCity: (c: Found[number]) => void
  usePosition: () => Promise<boolean>
}) {
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found | 'offline' | null>(null)
  const [denied, setDenied] = useState(false)
  const [asking, setAsking] = useState(false)
  // Faux dès que la fenêtre est fermée : une réponse tardive du GPS ne ferme pas la suivante.
  const shown = useRef(true)
  useEffect(() => {
    shown.current = true
    return () => {
      shown.current = false
    }
  }, [])

  useEffect(() => {
    setFound(null)
    const q = query.trim()
    if (q.length < 2) return
    const stop = new AbortController()
    const later = setTimeout(() => {
      fetch(searchUrl(q), { signal: stop.signal })
        .then((r) => r.json())
        .then((json) => !stop.signal.aborted && setFound(parsePlaces(json)))
        .catch(() => !stop.signal.aborted && setFound('offline'))
    }, 300)
    return () => {
      clearTimeout(later)
      stop.abort()
    }
  }, [query])

  const locate = async () => {
    setAsking(true)
    setDenied(false)
    const ok = await usePosition()
    if (!shown.current) return
    setAsking(false)
    if (ok) onClose()
    else setDenied(true)
  }

  return (
    <Sheet open onClose={onClose} title="Météo">
      <button type="button" className="btn btn--secondary btn--block" onClick={locate} disabled={asking}>
        📍 Ma position
      </button>
      {denied && (
        <p className="muted" role="status">
          Position indisponible. Autorise-la dans les réglages du téléphone, ou choisis une ville.
        </p>
      )}
      <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher une ville" aria-label="Chercher une ville" />
      {found === 'offline' && <p className="muted">La recherche a besoin du réseau.</p>}
      {Array.isArray(found) && found.length === 0 && <p className="muted">Aucune ville trouvée.</p>}
      {Array.isArray(found) && (
        <div className="meteo__results">
          {found.map((c) => (
            <button
              key={`${c.lat},${c.lon}`}
              type="button"
              className="btn btn--secondary btn--block"
              onClick={() => {
                chooseCity(c)
                onClose()
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
      <p className="meta">Données Open-Meteo.com</p>
    </Sheet>
  )
}
