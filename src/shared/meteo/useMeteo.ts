/**
 * Météo de l'accueil. La ville choisie est privée et synchronisée (`userPrefs/meteo_<uid>`) ;
 * la position du téléphone et la dernière prévision restent sur l'appareil.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { useStored } from '../lib/localStore'
import { forecastUrl, isFor, isFresh, parseForecast, pickPlace, roundCoord, type Forecast, type Place } from './logic'

type CityDoc = BaseDoc & Partial<Place>
type Cached = { name: string; forecast: Forecast }

export function useMeteo() {
  const { uid } = useScope()
  const { docs, loading } = useCollection<CityDoc>('userPrefs')
  const prefs = useRepo<CityDoc>('userPrefs')
  const id = `meteo_${uid}`
  const [position, setPosition] = useStored<Place | null>(`qg_meteo_place_${uid}`, null)
  const [cached, setCached] = useStored<Cached | null>(`qg_meteo_${uid}`, null)
  const place = pickPlace(docs.find((d) => d.id === id), position)
  // Change au retour sur l'appli et au retour du réseau : on redemande si la valeur a vieilli.
  const [wake, setWake] = useState(0)
  const last = useRef(cached)
  last.current = cached

  useEffect(() => {
    const again = () => document.visibilityState === 'visible' && setWake((n) => n + 1)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('online', again)
    // Appli laissée ouverte : on revérifie de temps en temps.
    const timer = setInterval(again, 5 * 60 * 1000)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', again)
      window.removeEventListener('online', again)
    }
  }, [])

  const { lat, lon, name } = place
  useEffect(() => {
    const wanted = { name, lat, lon, chosenAt: '' }
    // Pas de demande avant de connaître la ville enregistrée.
    if (loading || isFresh(last.current?.forecast ?? null, wanted, new Date())) return
    const stop = new AbortController()
    fetch(forecastUrl(wanted), { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const forecast = parseForecast(json, wanted, new Date())
        if (forecast && !stop.signal.aborted) setCached({ name, forecast })
      })
      .catch(() => {}) // Sans réseau : la dernière valeur reste.
    return () => stop.abort()
  }, [loading, lat, lon, name, wake, setCached])

  const chooseCity = useCallback(
    (city: { name: string; lat: number; lon: number }) => {
      prefs
        .upsert(id, { name: city.name, lat: city.lat, lon: city.lon, chosenAt: new Date().toISOString(), ownerId: uid, visibility: 'private' })
        .catch((e) => reportDataError('userPrefs', e))
    },
    [prefs, id, uid],
  )

  /** Lue seulement à la demande, arrondie ; faux si le téléphone refuse ou ne sait pas. */
  const usePosition = useCallback(
    () =>
      new Promise<boolean>((done) => {
        if (!navigator.geolocation) return done(false)
        // Daté du toucher : une ville choisie pendant que le GPS cherche l'emporte.
        const chosenAt = new Date().toISOString()
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            setPosition({ name: 'Ma position', lat: roundCoord(coords.latitude), lon: roundCoord(coords.longitude), chosenAt })
            done(true)
          },
          () => done(false),
          { timeout: 10000, maximumAge: 600000 },
        )
      }),
    [setPosition],
  )

  // Au chargement, on montre ce qu'on avait ; ensuite, seulement la prévision du lieu choisi.
  const shownName = loading && cached ? cached.name : name
  const forecast = loading ? (cached?.forecast ?? null) : isFor(cached?.forecast ?? null, place) ? cached!.forecast : null

  return { name: shownName, forecast, chooseCity, usePosition }
}
