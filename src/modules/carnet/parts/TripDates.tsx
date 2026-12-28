import { useEffect, useState } from 'react'
import { useToast } from '../../../shared/ui'
import { checkTripInput, withDates } from '../logic'
import { useCarnet } from '../store'
import type { Trip } from '../types'

/** Dates du voyage, saisies depuis l'étape « Dates ». */
export function TripDates({ trip }: { trip: Trip }) {
  const carnet = useCarnet()
  const toast = useToast()
  const [start, setStart] = useState(trip.start)
  const [end, setEnd] = useState(trip.end)

  useEffect(() => {
    setStart(trip.start)
    setEnd(trip.end)
  }, [trip.id, trip.start, trip.end])

  const save = () => {
    const error = checkTripInput(trip.name, start, end)
    if (error) {
      toast(error)
      return
    }
    carnet.updateTrip(trip.id, { start, end })
    if (carnet.state.preps[trip.id]) carnet.setStep(trip.id, 'dates', (s) => withDates(s, { ...trip, start, end }))
    toast(start ? 'Dates enregistrées' : 'Dates retirées')
  }

  return (
    <section className="card csection">
      <div className="eyebrow">Dates du voyage</div>
      <label className="stack stack--sm">
        <span className="meta">Aller</span>
        <input className="field" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
      </label>
      <label className="stack stack--sm">
        <span className="meta">Retour</span>
        <input className="field" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
      </label>
      <button type="button" className="btn btn--secondary btn--block" onClick={save}>
        Enregistrer les dates
      </button>
    </section>
  )
}
