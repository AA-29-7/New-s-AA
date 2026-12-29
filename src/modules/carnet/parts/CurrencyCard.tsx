import { useState } from 'react'
import { useToast } from '../../../shared/ui'
import { fetchRate } from '../money'
import { useCarnet } from '../store'
import type { Trip } from '../types'

/** Devise sur place : un seul taux pour le voyage. */
export function CurrencyCard({ trip }: { trip: Trip }) {
  const carnet = useCarnet()
  const toast = useToast()
  const [code, setCode] = useState(trip.currency ?? '')
  const [rate, setRate] = useState(trip.rate ? String(trip.rate).replace('.', ',') : '')

  const save = (c: string, r: string) => {
    const value = parseFloat(r.replace(',', '.'))
    if (!c) {
      carnet.setCurrency(trip.id, null, null)
      toast('Voyage en euros')
    } else if (c.length !== 3 || !(value > 0)) toast('Indique le code (USD…) et le taux')
    else {
      carnet.setCurrency(trip.id, c, value)
      toast(`1 € = ${value.toLocaleString('fr-FR')} ${c}`)
    }
  }
  const refresh = async () => {
    const value = await fetchRate(code)
    if (value == null) {
      toast('Taux indisponible : saisis-le à la main')
      return
    }
    setRate(String(value).replace('.', ','))
    save(code, String(value))
  }

  return (
    <details className="card csection">
      <summary className="eyebrow">Devise sur place{trip.currency ? ` · ${trip.currency}` : ''}</summary>
      <label className="stack stack--sm">
        <span className="meta">Code (vide = euros)</span>
        <input className="field" maxLength={3} placeholder="USD" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
      </label>
      <label className="stack stack--sm">
        <span className="meta">1 € vaut</span>
        <input className="field" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
      </label>
      <button type="button" className="btn btn--secondary btn--block" disabled={code.length !== 3} onClick={() => void refresh()}>
        Prendre le taux du jour
      </button>
      <button type="button" className="btn btn--outline btn--block" onClick={() => save(code, rate)}>
        Enregistrer
      </button>
    </details>
  )
}
