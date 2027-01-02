/** Vision : des documents privés dans `vision`, les photos à part dans `visionPhotos`. */
import { useEffect, useMemo, useState } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { resizeImage } from '../carnet/imageResize'
import { isoDate } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { canActivate, mergeImport, missingBosses, parseImport, type Objective, type VisionStep } from './logic'

type VisionDoc = BaseDoc & Partial<Omit<Objective, 'id'>> & { words?: string[] }
type PhotoDoc = BaseDoc & { objectiveId: string; data: string }

/** Au-delà, on fait avec ce qu'on a : réseau annoncé mais muet. */
const PATIENCE = 3000

const fire = (p: Promise<unknown>) => void p.catch((e) => reportDataError('vision', e))
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
/** Identifiants d'étapes triables : l'ordre d'ajout est l'ordre d'affichage. */
const stepId = (i = 0) => `s${Date.now().toString(36).padStart(9, '0')}${String(i).padStart(3, '0')}`

export function useVision() {
  const { uid } = useScope()
  const day = isoDate(useToday())
  const { docs, loading, fromCache, error } = useCollection<VisionDoc>('vision', { metadata: true })
  const repo = useRepo<VisionDoc>('vision')
  const photos = useRepo<PhotoDoc>('visionPhotos')

  const [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE)
    return () => clearTimeout(timer)
  }, [])
  // Rien ne s'écrit tant qu'on ne sait pas ce qui existe. Les écritures qui pourraient remplacer ou
  // doubler (import, photos) exigent en plus une liste confirmée par le serveur.
  const synced = !loading && !error && !fromCache && navigator.onLine
  const ready = !loading && !error && (!fromCache || !navigator.onLine || late)

  const wordsId = `${uid}_words`
  const prefix = `${uid}_o_`
  const words = useMemo(() => docs.find((d) => d.id === wordsId)?.words ?? [], [docs, wordsId])
  const objectives = useMemo<Objective[]>(
    () =>
      docs
        .filter((d) => d.id.startsWith(prefix) && d.name !== undefined)
        .map((d) => ({
          id: d.id,
          name: d.name ?? '',
          domain: d.domain ?? '',
          when: d.when ?? '',
          active: !!d.active,
          order: d.order ?? 0,
          steps: d.steps ?? {},
          reward: d.reward ?? '',
          boss: d.boss ?? '',
          link: d.link ?? null,
          finished: !!d.finished,
          touchedOn: d.touchedOn ?? day,
        }))
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)),
    [docs, prefix, day],
  )

  const save = (id: string, data: Partial<VisionDoc>) => {
    if (ready) fire(repo.upsert(id, { ...data, ownerId: uid, visibility: 'private' }))
  }

  const setWord = (word: string, on: boolean) => {
    if (ready) fire(repo.arrayToggle(wordsId, 'words', word, on, { ownerId: uid, visibility: 'private' }))
  }

  const create = (o: Partial<Objective> & { name: string }, order: number) => {
    const id = newId(prefix)
    save(id, { domain: '', when: '', active: false, steps: {}, reward: '', finished: false, ...o, order, touchedOn: day })
    return id
  }
  const nextOrder = () => objectives.reduce((n, o) => Math.max(n, o.order), 0) + 1

  return {
    words,
    objectives,
    loading: !ready,
    error,
    day,
    /** Mot par mot : un appareil en retard n'efface pas ceux de l'autre. */
    setWord,
    create: (name: string) => create({ name, active: canActivate(objectives) }, nextOrder()),
    // Remettre un objectif en cours repart de zéro : pas de relance immédiate.
    update: (id: string, patch: Partial<Omit<Objective, 'id' | 'steps'>>) => save(id, patch.active ? { ...patch, touchedOn: day } : patch),
    addStep: (o: Objective, text: string) => save(o.id, { steps: { [stepId()]: { text, done: false } }, touchedOn: day }),
    /** Chaque étape est écrite à part ; seule une coche compte comme une avancée. */
    setStep: (o: Objective, id: string, step: VisionStep) =>
      save(o.id, { steps: { [id]: step }, ...(step.done && !o.steps[id]?.done ? { touchedOn: day } : {}) }),
    async remove(o: Objective) {
      if (!ready) return
      fire(repo.remove(o.id))
      for (const slot of [0, 1]) {
        const id = photoId(uid, o.id, slot)
        const found = await photos.get(id).catch(() => null)
        if (found) fire(photos.remove(id))
      }
    },
    /** Ajoute ce que le texte apporte de nouveau ; `null` sans connexion (on risquerait de tout doubler). */
    importText(text: string) {
      if (!synced) return null
      const active = objectives.filter((o) => o.active && !o.finished).length
      const parsed = parseImport(text)
      const added = mergeImport(words, objectives.map((o) => o.name), active, parsed)
      const filled = missingBosses(objectives, parsed)
      filled.forEach(({ id, boss }) => save(id, { boss }))
      const newWords = added.words.filter((w) => !words.includes(w))
      newWords.forEach((w) => setWord(w, true))
      const first = nextOrder()
      added.objectives.forEach((o, i) => {
        const steps = Object.fromEntries(o.steps.map((s, j) => [stepId(j), { text: s, done: false }]))
        create({ ...o, steps }, first + i)
      })
      return { words: newWords.length, objectives: added.objectives.length, bosses: filled.length }
    },
  }
}

export type VisionStore = ReturnType<typeof useVision>

const photoId = (uid: string, objectiveId: string, slot: number) => `${uid}_p_${objectiveId}_${slot}`

/** Les deux photos d'un objectif, chargées seulement quand sa carte est à l'écran. */
export function usePhotos(objectiveId: string) {
  const { uid } = useScope()
  const { docs, loading, fromCache, error } = useCollection<PhotoDoc>('visionPhotos', { eq: { objectiveId }, metadata: true })
  const photos = useRepo<PhotoDoc>('visionPhotos')
  return {
    /** Faux tant qu'un emplacement vide pourrait cacher une photo déjà enregistrée. */
    known: !loading && !error && !fromCache,
    photos: [0, 1].map((slot) => docs.find((d) => d.id === photoId(uid, objectiveId, slot))?.data),
    /** Échoue sans toucher à l'ancienne photo si l'image est illisible ou trop lourde. */
    async set(slot: number, file: File) {
      const data = await resizeImage(file)
      fire(photos.upsert(photoId(uid, objectiveId, slot), { objectiveId, data, ownerId: uid, visibility: 'private' }))
    },
    remove: (slot: number) => fire(photos.remove(photoId(uid, objectiveId, slot))),
  }
}
