import { useState } from 'react'
import { markerImage, orderedPins, pinId } from '../steps'
import { useTripPhotos } from '../store'
import type { Trip } from '../types'
import { PlaceSheet } from './PlaceSheet'
import { Places } from './Places'
import { TripMap } from './TripMap'

/** Carte et étapes d'un voyage. Les photos ne sont chargées que lorsque cette section est affichée. */
export function TripItinerary({ trip, canEdit }: { trip: Trip; canEdit: boolean }) {
  const { photos } = useTripPhotos(trip)
  const [openId, setOpenId] = useState<string>()
  const pins = orderedPins(trip.pins)
  return (
    <>
      <TripMap
        line
        height={300}
        pins={pins.map((pin, i) => ({
          label: pin[0],
          lon: pin[1],
          lat: pin[2],
          n: i + 1,
          image: markerImage(photos.find((p) => p.place === pinId(pin))?.data),
          onPick: () => setOpenId(pinId(pin)),
        }))}
      />
      <Places trip={trip} canEdit={canEdit} onOpen={setOpenId} />
      <PlaceSheet trip={trip} pin={trip.pins.find((p) => pinId(p) === openId)} canEdit={canEdit} onClose={() => setOpenId(undefined)} />
    </>
  )
}
