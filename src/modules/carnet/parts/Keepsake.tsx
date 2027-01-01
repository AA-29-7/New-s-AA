import { useEffect, useRef, useState } from 'react'
import { nameOf, usePerson } from '../../../shared/person'
import { ProgressBar, Sheet, Sticker, useToast } from '../../../shared/ui'
import { destinationEmoji } from '../destination'
import { keepsakeLock, pickMoments, sceneAt, stopsOf, storyboard, videoFormat, MAX_MOMENTS } from '../keepsake'
import { drawPoster, drawScene, palette, prepare, POSTER, VIDEO, type Story } from '../keepsakeDraw'
import { isPast, itineraryOf, souvenirs, tripDays } from '../logic'
import { useCarnet, useTripPhotos } from '../store'
import type { Photo, Trip } from '../types'
import { formatRange } from './bits'

type Kind = 'poster' | 'video'
interface Result {
  url: string
  file: File
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

/** La vidéo et l'affiche du voyage, débloquées au retour, fabriquées sur le téléphone. */
export function Keepsake({ trip }: { trip: Trip }) {
  const { me } = usePerson()
  const carnet = useCarnet()
  const toast = useToast()
  const { photos, loading } = useTripPhotos(trip)
  const [open, setOpen] = useState<Kind>()
  const [result, setResult] = useState<Result>()
  const [progress, setProgress] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Arrête la création en cours (fermeture, écran quitté). */
  const stop = useRef<() => void>(() => {})
  const real = photos.filter((p) => p.data)
  const lock = keepsakeLock(trip, real.length, me)

  useEffect(() => () => stop.current(), [])
  useEffect(() => () => void (result && URL.revokeObjectURL(result.url)), [result])

  const story = (all: Photo[]): Story => {
    const days = tripDays(trip)
    const stops = stopsOf(trip.pins, all)
    const rank = carnet.trips
      .filter((t) => !t.state && t.owner === trip.owner && isPast(t))
      .sort((a, b) => a.start.localeCompare(b.start))
      .findIndex((t) => t.id === trip.id)
    const shown = souvenirs(trip).shown.map((q) => ({ who: trip.owner === 'both' ? nameOf(q.who) : '', text: q.text }))
    return {
      title: trip.name,
      dates: formatRange(trip.start, trip.end),
      flag: destinationEmoji(trip),
      facts: [plural(days, 'jour'), stops.length > 0 && plural(stops.length, 'étape'), plural(all.length, 'photo')].filter(Boolean).join(' · '),
      badge: rank >= 0 ? `Voyage n° ${rank + 1} de ${trip.owner === 'both' ? 'notre' : 'ma'} collection` : '',
      stops,
      moments: pickMoments(trip.pins, all, MAX_MOMENTS),
      days: itineraryOf(trip, carnet.state.preps[trip.id]),
      quotes: shown.length ? shown : trip.memory ? [{ who: '', text: trip.memory }] : [],
    }
  }

  const done = (blob: Blob, ext: string) => {
    const file = new File([blob], `${trip.name}.${ext}`, { type: blob.type })
    setResult({ url: URL.createObjectURL(file), file })
  }

  const close = () => {
    stop.current()
    setOpen(undefined)
    setResult(undefined)
    setProgress(0)
  }

  const create = async (kind: Kind) => {
    const format = kind === 'video' ? videoFormat((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) : null
    if (kind === 'video' && !format) {
      toast('Ce navigateur ne sait pas créer de vidéo')
      return
    }
    setResult(undefined)
    setProgress(0)
    setOpen(kind)
    let cancelled = false
    // La vidéo se dessine sans qu'on touche l'écran : il ne doit pas se mettre en veille.
    const awake = kind === 'video' ? navigator.wakeLock?.request('screen').catch(() => undefined) : undefined
    const sleep = () => void awake?.then((lock) => lock?.release().catch(() => {}))
    stop.current = () => {
      cancelled = true
      sleep()
    }
    try {
      const s = story(real)
      const pal = palette()
      const images = await prepare(s, pal)
      const el = canvas.current
      const ctx = el?.getContext('2d')
      if (cancelled || !el || !ctx) return

      if (kind === 'poster') {
        el.width = POSTER.width * POSTER.scale
        el.height = POSTER.height * POSTER.scale
        drawPoster(ctx, pal, images, s)
        el.toBlob((blob) => {
          if (cancelled) return
          if (blob) done(blob, 'png')
          else toast('L’affiche n’a pas pu être créée')
        }, 'image/png')
        return
      }

      el.width = VIDEO.width
      el.height = VIDEO.height
      const { scenes, duration } = storyboard({ moments: s.moments.length, stops: s.stops.length, quotes: s.quotes.length })
      drawScene(ctx, pal, images, s, scenes[0], 0)
      const stream = el.captureStream(30)
      const recorder = new MediaRecorder(stream, { mimeType: format!.mime, videoBitsPerSecond: 5_000_000 })
      const chunks: Blob[] = []
      let frame = 0
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        sleep()
        if (!cancelled) done(new Blob(chunks, { type: format!.type }), format!.ext)
      }
      // Écran caché : le téléphone ne dessine plus, la vidéo serait figée.
      const hidden = () => {
        if (!document.hidden) return
        abort()
        setOpen(undefined)
        toast('Vidéo interrompue : garde l’appli à l’écran pendant la création')
      }
      const abort = () => {
        cancelled = true
        sleep()
        cancelAnimationFrame(frame)
        document.removeEventListener('visibilitychange', hidden)
        if (recorder.state !== 'inactive') recorder.stop()
      }
      stop.current = abort
      document.addEventListener('visibilitychange', hidden)
      // L'appli a pu être quittée pendant le chargement des photos.
      if (document.hidden) return hidden()
      recorder.start(1000)
      const start = performance.now()
      const tick = () => {
        const t = (performance.now() - start) / 1000
        const now = sceneAt(scenes, t)
        drawScene(ctx, pal, images, s, now.scene, now.progress)
        setProgress(Math.min(1, t / duration))
        if (t < duration) frame = requestAnimationFrame(tick)
        else {
          document.removeEventListener('visibilitychange', hidden)
          recorder.stop()
        }
      }
      frame = requestAnimationFrame(tick)
    } catch (e) {
      sleep()
      console.error('Création impossible', e)
      toast('La création a échoué sur cet appareil')
      setOpen(undefined)
    }
  }

  const share = async () => {
    if (!result) return
    try {
      await navigator.share({ files: [result.file], title: trip.name })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast('Partage impossible : utilise « Télécharger »')
    }
  }
  const canShare = !!result && !!navigator.canShare?.({ files: [result.file] })

  if (loading) return null

  return (
    <div className="stack stack--sm">
      <strong>Vidéo et affiche</strong>
      {lock ? (
        <div className="inset keepsake__lock">
          <Sticker emoji="🔒" color="honey" size={34} />
          <span className="meta">{lock}</span>
        </div>
      ) : (
        <div className="keepsake__actions">
          <button type="button" className="btn btn--secondary" onClick={() => void create('video')}>
            🎬 Créer la vidéo
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => void create('poster')}>
            🖼️ Créer l’affiche
          </button>
        </div>
      )}
      <Sheet open={!!open} onClose={close} title={open === 'video' ? 'La vidéo' : 'L’affiche'} closeLabel="Fermer">
        {!result && (
          <>
            <p className="meta">{open === 'video' ? 'Création en cours : garde cet écran ouvert.' : 'Création en cours…'}</p>
            {open === 'video' && <ProgressBar value={progress} />}
          </>
        )}
        <canvas ref={canvas} className="keepsake__preview" hidden={!!result} />
        {result && open === 'video' && <video className="keepsake__preview" src={result.url} controls playsInline />}
        {result && open === 'poster' && <img className="keepsake__preview" src={result.url} alt={`Affiche ${trip.name}`} />}
        {result && (
          <>
            {canShare && (
              <button type="button" className="btn btn--primary btn--block" onClick={() => void share()}>
                Enregistrer ou partager
              </button>
            )}
            <a className="btn btn--secondary btn--block" href={result.url} download={result.file.name}>
              Télécharger
            </a>
          </>
        )}
      </Sheet>
    </div>
  )
}
