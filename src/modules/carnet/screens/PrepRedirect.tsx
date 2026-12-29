import { Navigate, useParams } from 'react-router-dom'
import { usePerson } from '../../../shared/person'
import { legacyPrepPath } from '../sections'
import { useCarnet } from '../store'

/** Anciennes adresses « /carnet/preparer/… » : la préparation est dans la fiche du voyage. */
export function PrepRedirect() {
  const { tripId, stepId } = useParams()
  const carnet = useCarnet()
  const { me } = usePerson()
  if (!tripId && carnet.loading) return <div className="page carnet" aria-busy="true"><div className="skeleton tripskeleton" /></div>
  const to = legacyPrepPath({
    tripId,
    stepId,
    nextId: carnet.nextTrip?.id,
    trips: carnet.trips,
    preps: carnet.state.preps,
    today: new Date(),
    me,
  })
  return <Navigate to={to} replace />
}
