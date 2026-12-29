import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePerson, type Owner } from '../../../shared/person'
import { Sheet, useToast } from '../../../shared/ui'
import { useCarnet } from '../store'
import type { Trip } from '../types'
import { BASE } from './common'
import { tripPath } from '../paths'
import { TripSheet } from './TripSheet'

/** « Gérer » un voyage : modifier, dupliquer, mettre de côté, supprimer. */
export function TripActions({ trip }: { trip: Trip }) {
  const carnet = useCarnet()
  const navigate = useNavigate()
  const toast = useToast()
  const [open, setOpen] = useState<'menu' | 'edit' | 'copy' | 'delete' | null>(null)
  const { me } = usePerson()
  const close = () => setOpen(null)

  const setState = (state: Trip['state'] | null, message: string) => {
    carnet.updateTrip(trip.id, { state })
    toast(message)
    close()
  }
  const duplicate = (owner: Owner) => {
    const id = carnet.duplicateTrip(trip.id, owner)
    close()
    if (id) navigate(tripPath(id, 'prep'))
  }
  const remove = () => {
    close()
    navigate(`${BASE}/voyages`, { replace: true })
    void carnet.deleteTrip(trip.id)
    toast('Voyage supprimé')
  }

  return (
    <>
      <button type="button" className="btn btn--surface btn--compact" onClick={() => setOpen('menu')}>
        ⋯ Gérer
      </button>
      <Sheet open={open === 'menu'} onClose={close} title={trip.name}>
        <button type="button" className="btn btn--secondary btn--block" onClick={() => setOpen('edit')}>
          Modifier
        </button>
        <button type="button" className="btn btn--secondary btn--block" onClick={() => setOpen('copy')}>
          Dupliquer
        </button>
        {trip.state ? (
          <button type="button" className="btn btn--secondary btn--block" onClick={() => setState(null, 'Voyage réactivé')}>
            Réactiver
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => setState('archive', 'Voyage archivé')}>
              Archiver
            </button>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => setState('annule', 'Voyage annulé')}>
              Annuler le voyage
            </button>
          </>
        )}
        <button type="button" className="btn btn--danger btn--block" onClick={() => setOpen('delete')}>
          Supprimer
        </button>
      </Sheet>
      <Sheet open={open === 'copy'} onClose={close} title="Dupliquer" closeLabel="Annuler">
        <button type="button" className="btn btn--secondary btn--block" onClick={() => duplicate('both')}>
          Copie commune
        </button>
        <button type="button" className="btn btn--secondary btn--block" onClick={() => duplicate(me)}>
          Copie perso
        </button>
      </Sheet>
      <Sheet open={open === 'delete'} onClose={close} title="Supprimer ?" closeLabel="Garder">
        <p>Supprimer « {trip.name} », ses dépenses et ses photos ? C'est définitif.</p>
        <button type="button" className="btn btn--danger btn--block" onClick={remove}>
          Supprimer définitivement
        </button>
      </Sheet>
      <TripSheet trip={trip} open={open === 'edit'} onClose={close} />
    </>
  )
}
