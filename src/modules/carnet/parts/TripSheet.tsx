import { useEffect, useState } from 'react'
import { usePerson } from '../../../shared/person'
import { Segment, Sheet, useToast } from '../../../shared/ui'
import { checkTripInput, continentOf, newTrip, withDates } from '../logic'
import { useCarnet } from '../store'
import type { Trip } from '../types'

/** Feuille de voyage : création sans `trip`, modification avec. `needDates` = « On part ! ». */
export function TripSheet({
  trip,
  open,
  needDates,
  onClose,
  onSaved,
}: {
  trip?: Trip
  open: boolean
  needDates?: boolean
  onClose(): void
  onSaved?(id: string, end: string): void
}) {
  const { me } = usePerson()
  const carnet = useCarnet()
  const toast = useToast()
  const [name, setName] = useState('')
  const [owner, setOwner] = useState<'both' | 'me'>('both')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [country, setCountry] = useState('')

  useEffect(() => {
    if (!open) return
    setName(trip?.name ?? '')
    setOwner('both')
    setStart(trip?.start ?? '')
    setEnd(trip?.end ?? '')
    setCountry(trip?.country ?? '')
  }, [open])

  const save = () => {
    const error = checkTripInput(name, start, end) ?? (needDates && !start ? 'Indique les deux dates' : null)
    if (error) {
      toast(error)
      return
    }
    let id = trip?.id
    if (id) carnet.updateTrip(id, { name: name.trim(), start, end, country: country.trim(), continent: continentOf(country) })
    else id = carnet.createTrip({ name, owner: owner === 'me' ? me : 'both', start, end, country })
    if (start && carnet.state.preps[id]) carnet.setStep(id, 'dates', (s) => withDates(s, { ...(trip ?? newTrip(id!, name, 'both')), start, end }))
    if (!trip) toast(`« ${name.trim()} » créé`)
    onClose()
    onSaved?.(id, end)
  }

  return (
    <Sheet open={open} onClose={onClose} title={needDates ? 'On part !' : trip ? 'Modifier le voyage' : 'Nouveau voyage'} closeLabel="Annuler">
      <label className="stack stack--sm">
        <span className="eyebrow">Destination</span>
        <input className="field" autoFocus={!needDates} placeholder="Où allez-vous ?" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="stack stack--sm">
        <span className="eyebrow">Pays (facultatif)</span>
        <input className="field" value={country} onChange={(e) => setCountry(e.target.value)} />
      </label>
      {!trip && (
        <Segment
          options={[
            { value: 'both', label: 'Commun' },
            { value: 'me', label: 'Perso' },
          ]}
          value={owner}
          onChange={setOwner}
          label="Voyage commun ou perso"
        />
      )}
      <label className="stack stack--sm">
        <span className="eyebrow">Aller</span>
        <input className="field" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
      </label>
      <label className="stack stack--sm">
        <span className="eyebrow">Retour</span>
        <input className="field" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
      </label>
      {!needDates && <p className="meta">Sans dates, le voyage reste une idée.</p>}
      <button type="button" className="btn btn--primary btn--block" onClick={save}>
        {trip ? 'Enregistrer' : 'Créer le voyage'}
      </button>
    </Sheet>
  )
}
