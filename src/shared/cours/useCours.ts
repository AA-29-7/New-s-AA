/** Cours crypto de l'accueil : la dernière valeur reste sur l'appareil, redemandée après 5 minutes. */
import { useEffect, useState } from 'react'
import { getStored, useStored } from '../lib/localStore'
import { COURS_URL, FRESH_MS, isFresh, parseCours, type Cours } from './logic'

const KEY = 'qg_cours'

export function useCours(): Cours | null {
  const [cours, setCours] = useStored<Cours | null>(KEY, null)

  // Redessine même sans nouvelle valeur : l'heure affichée prend sa date le lendemain.
  const [, setTick] = useState(0)

  useEffect(() => {
    const stop = new AbortController()
    const ask = () => {
      if (document.visibilityState !== 'visible') return
      setTick((n) => n + 1)
      if (isFresh(getStored<Cours | null>(KEY, null), new Date())) return
      fetch(COURS_URL, { signal: stop.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const next = parseCours(json, new Date())
          if (next && !stop.signal.aborted) setCours(next)
        })
        .catch(() => {}) // Sans réseau ou quota atteint : la dernière valeur reste, avec son heure.
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    window.addEventListener('online', ask)
    const timer = setInterval(ask, FRESH_MS)
    return () => {
      stop.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', ask)
      window.removeEventListener('online', ask)
    }
  }, [setCours])

  return cours
}
