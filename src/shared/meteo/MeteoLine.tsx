import { useState } from 'react'
import { isoDate } from '../lib/dates'
import { describe } from './logic'
import { MeteoSheet } from './MeteoSheet'
import { useMeteo } from './useMeteo'
import './meteo.css'

/** Ligne discrète sous la ligne d'info : maintenant et demain. */
export function MeteoLine() {
  const { name, forecast, chooseCity, usePosition } = useMeteo()
  const [open, setOpen] = useState(false)
  const now = new Date()
  const said = forecast ? describe(forecast, isoDate(now), now) : {}
  const parts = [said.now, said.tomorrow].filter(Boolean)

  return (
    <>
      <button type="button" className="meteo home__info" onClick={() => setOpen(true)} aria-label={`Météo : ${[name, ...parts].join(', ')}. Changer de lieu`}>
        <span>📍 {name}</span>
        {parts.length === 0 && <span>· météo indisponible</span>}
        {parts.map((p) => (
          <span key={p}>· {p}</span>
        ))}
        {said.stale && parts.length > 0 && <span className="meta">{said.stale}</span>}
      </button>
      {open && <MeteoSheet onClose={() => setOpen(false)} chooseCity={chooseCity} usePosition={usePosition} />}
    </>
  )
}
