import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useCollection, usePeople, useRepo, type DeepPartial } from '../../lib/data'
import { parseIso } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { usePerson, type Owner } from '../../shared/person'
import { blankPrep, DEFAULT_PREFS } from './data/demo'
import type { ImportRow } from './importer'
import { frozenDiff } from './money'
import { balance, withDates, copyTrip, daysUntil, duplicatePrep, newTrip, onsiteTrip, withPending, continentOf, selectTrips } from './logic'
import {
  ownerUid,
  offerToDoc,
  prepDoc,
  prepPatch,
  toOffer,
  toPrep,
  toTrip,
  tripToDoc,
  type ExpenseDoc,
  type NoteDoc,
  type OfferDoc,
  type PhotoDoc,
  type PrefsDoc,
  type PrepDoc,
  type TripDoc,
} from './docs'
import { resizeImage } from './imageResize'
import { pinToDoc } from './steps'
import { datesOf, payerUpdate, planExpenses, tripDocId, type SheetTrip } from './sheet'
import type { CatId, Expense, Notebook, NotebookPage, Offer, Photo, Prefs, PrepTrip, Step, Trip } from './types'

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
/** Écritures lancées sans attendre : hors connexion, la promesse ne se résout qu'au retour du réseau. */
const fire = (p: Promise<unknown>) => void p.catch((e) => console.error('Écriture refusée', e))
const pageId = (tripId: string, index: number) => `${tripId}_${String(index).padStart(3, '0')}`
const shortMonth = (iso: string) => parseIso(iso).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })

export { daysUntil, isPast, tripDay } from './logic'

/* ---------- Données du Carnet ---------- */
function useCarnetData() {
  const { me } = usePerson()
  const { uidOf } = usePeople()
  const myUid = uidOf(me)
  const today = useToday()

  const tripDocs = useCollection<TripDoc>('trips')
  const expenseDocs = useCollection<ExpenseDoc>('tripExpenses')
  const noteDocs = useCollection<NoteDoc>('tripNotes')
  const prepDocs = useCollection<PrepDoc>('tripPreps')
  const prefsDocs = useCollection<PrefsDoc>('userPrefs')

  const tripsRepo = useRepo<TripDoc>('trips')
  const expensesRepo = useRepo<ExpenseDoc>('tripExpenses')
  const notesRepo = useRepo<NoteDoc>('tripNotes')
  const prepsRepo = useRepo<PrepDoc>('tripPreps')
  const photosRepo = useRepo<PhotoDoc>('tripPhotos')
  const prefsRepo = useRepo<PrefsDoc>('userPrefs')
  const offerDocs = useCollection<OfferDoc>('tripOffers')
  const offersRepo = useRepo<OfferDoc>('tripOffers')
  const prefsId = `carnet_${myUid}`

  /** Préparations créées sur ce téléphone, visibles tout de suite (avant le premier instantané du serveur). */
  const [optimistic, setOptimistic] = useState<Record<string, { prep: PrepTrip; at: number }>>({})

  /** Même chose pour les voyages : la fiche s'ouvre dès la création. */
  const [pendingTrips, setPendingTrips] = useState<Record<string, Trip>>({})
  // Dès que la base le renvoie, elle seule fait foi (sinon une suppression resterait affichée).
  useEffect(() => {
    if (tripDocs.docs.some((d) => d.id in pendingTrips))
      setPendingTrips((p) => Object.fromEntries(Object.entries(p).filter(([id]) => !tripDocs.docs.some((d) => d.id === id))))
  }, [tripDocs.docs, pendingTrips])

  const loading = tripDocs.loading || expenseDocs.loading || noteDocs.loading || prepDocs.loading || prefsDocs.loading || offerDocs.loading

  // Étapes à jour, même pour une écriture différée ou après une attente : le tableau est réécrit en entier.
  const latestTrips = useRef<Trip[]>([])

  return useMemo(() => {
    const { sorted: trips, lastTrip, friseTrips } = selectTrips(withPending(tripDocs.docs.map(toTrip), pendingTrips), today)
    const nextTrip = onsiteTrip(trips, today, me)
    const tripById = (id: string | undefined) => trips.find((t) => t.id === id)
    latestTrips.current = trips

    const expensesByTrip = new Map<string, Expense[]>()
    for (const d of expenseDocs.docs) {
      const list = expensesByTrip.get(d.tripId) ?? []
      list.push({ id: d.id, cat: d.cat, label: d.label, amount: d.amount, who: d.who, day: d.day, share: d.share, orig: d.orig, note: d.note, fileWho: d.fileWho, at: d.at ?? 0, pending: d.pending })
      expensesByTrip.set(d.tripId, list)
    }
    for (const list of expensesByTrip.values()) list.sort((a, b) => a.at - b.at)
    const expensesOf = (trip: Trip): Expense[] => expensesByTrip.get(trip.id) ?? []

    const preps: Record<string, PrepTrip> = {}
    for (const [id, o] of Object.entries(optimistic)) {
      preps[id] = o.prep
    }
    for (const d of prepDocs.docs) {
      preps[d.id] = toPrep(d)
    }

    const mine = prefsDocs.docs.find((d) => d.id === prefsId)
    const prefs: Prefs = {
      saved: mine?.saved ?? DEFAULT_PREFS.saved,
      dismissed: mine?.dismissed ?? DEFAULT_PREFS.dismissed,
      homeOrder: mine?.homeOrder ?? DEFAULT_PREFS.homeOrder,
      homeOn: mine?.homeOn ?? DEFAULT_PREFS.homeOn,
      origin: mine?.origin ?? DEFAULT_PREFS.origin,
      exportedAt: mine?.exportedAt ?? 0,
      packTemplates: mine?.packTemplates ?? [],
      lastCat: mine?.lastCat ?? DEFAULT_PREFS.lastCat,
      filters: mine?.filters ?? DEFAULT_PREFS.filters,
    }
    const priv = { ownerId: myUid, visibility: 'private' } as const
    const setPrefs = (patch: DeepPartial<PrefsDoc>) => fire(prefsRepo.upsert(prefsId, { ...patch, ...priv }))

    const notebookOf = (tripId: string): Notebook => {
      const mode = noteDocs.docs.find((d) => d.id === `${tripId}_mode`)?.mode ?? null
      const pages = noteDocs.docs
        .filter((d) => d.tripId === tripId && d.index != null)
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      return {
        mode,
        pages: pages.map((d): NotebookPage => ({ index: d.index, day: d.day, title: d.title ?? '', text: d.text ?? '', author: d.author, photos: d.photos ?? [] })),
      }
    }

    /** `ownerId` d'un document du carnet : celui qu'il a déjà (les règles l'imposent), sinon celui du voyage. */
    const noteOwner = (tripId: string, docId: string): string | null => {
      const existing = noteDocs.docs.find((d) => d.id === docId)
      if (existing) return existing.ownerId
      const trip = tripById(tripId)
      return trip ? ownerUid(trip.owner, uidOf) : null
    }

    const freezeSettlement = (trip: Trip) => {
      const diff = frozenDiff(trip, expensesOf(trip))
      if (diff != null) fire(tripsRepo.edit(trip.id, { settledDiff: diff }))
    }
    const setPrep = (id: string, fn: (p: PrepTrip) => PrepTrip) => {
      const before = preps[id]
      if (!before) return
      const patch = prepPatch(before, fn(before))
      if (Object.keys(patch).length) fire(prepsRepo.edit(id, patch))
    }

    /** Écrit la préparation d'un voyage, visible tout de suite sur ce téléphone. */
    const putPrep = (prep: PrepTrip, ownerId: string | null) => {
      const at = Date.now()
      setOptimistic((o) => ({ ...o, [prep.id]: { prep, at } }))
      fire(prepsRepo.upsert(prep.id, { ...prepDoc(prep, at), ownerId }))
    }
    const putTrip = (trip: Trip, prep: PrepTrip) => {
      const ownerId = ownerUid(trip.owner, uidOf)
      setPendingTrips((p) => ({ ...p, [trip.id]: trip }))
      fire(tripsRepo.upsert(trip.id, tripToDoc(trip, ownerId)))
      putPrep(prep, ownerId)
    }

    return {
      loading,
      trips,
      tripById,
      nextTrip,
      lastTrip,
      friseTrips,
      expensesOf,
      notebookOf,
      /** Offres importées, les plus récentes d'abord. */
      offers: offerDocs.docs.filter((d) => !d.hidden).map(toOffer).sort((a, b) => b.id - a.id),
      addOffers: (offers: Offer[]) => {
        for (const o of offers) fire(offersRepo.upsert(String(o.id), { ...offerToDoc(o), ownerId: null }))
      },
      removeOffer: (id: number) => fire(offersRepo.remove(String(id))),
      /** Pour les écrans qui lisent l'état comme avant : préparations, préférences. */
      state: { preps, ...prefs, settled: Object.fromEntries(trips.map((t) => [t.id, !!t.settled])) },
      setPrefs,

      /** Ajoute une dépense. */
      addExpense: (trip: Trip, e: Omit<Expense, 'id' | 'at' | 'pending'>) => {
        const base = Date.now()
        fire(expensesRepo.upsert(newId('e'), { ...e, tripId: trip.id, at: base, ownerId: ownerUid(trip.owner, uidOf) }))
        freezeSettlement(trip)
        setPrefs({ lastCat: e.cat as CatId })
      },
      settle: (trip: Trip) => {
        if (trip.owner === 'both') fire(tripsRepo.edit(trip.id, { settled: true, settledDiff: balance(expensesOf(trip)).diff }))
      },
      /** Avant de toucher aux dépenses d'un voyage réglé à l'ancienne, on fige ce qui a été réglé. */
      freezeSettlement,
      /** Ajoute des dépenses reprises ; `settled` : elles étaient déjà remboursées. */
      importExpenses: (trip: Trip, rows: ImportRow[], settled: boolean) => {
        const before = expensesOf(trip)
        freezeSettlement(trip)
        const now = Date.now()
        rows.forEach((r, i) => fire(expensesRepo.create({ ...r, tripId: trip.id, at: now + i, ownerId: ownerUid(trip.owner, uidOf) })))
        if (settled && trip.owner === 'both') {
          const already = trip.settledDiff ?? (trip.settled ? balance(before).diff : 0)
          fire(tripsRepo.edit(trip.id, { settled: true, settledDiff: already + balance(rows as Expense[]).diff }))
        }
      },
      updateExpense: (trip: Trip, id: string, patch: Partial<Omit<Expense, 'id' | 'at' | 'pending'>>) => {
        freezeSettlement(trip)
        fire(expensesRepo.edit(id, patch))
      },
      removeExpense: (trip: Trip, id: string) => {
        freezeSettlement(trip)
        fire(expensesRepo.remove(id))
      },
      /** Écrit les voyages du classeur ; réimporter met à jour les mêmes documents. */
      importSheet: (items: { sheet: SheetTrip; existing?: Trip; year: number; removeStale: boolean }[]) => {
        const now = Date.now()
        for (const { sheet, existing, year, removeStale } of items) {
          const id = existing?.id ?? tripDocId(sheet, year)
          // Un voyage déjà là garde son année ; les jours et mois suivent le classeur.
          const dates = datesOf(sheet, existing?.start ? Number(existing.start.slice(0, 4)) : year)
          if (existing) {
            freezeSettlement(existing)
            const moved = dates.start !== existing.start || dates.end !== existing.end
            fire(tripsRepo.edit(id, { comment: sheet.comment, ...(moved ? dates : {}), ...(existing.country ? {} : { country: sheet.country, continent: continentOf(sheet.country) }) }))
            if (moved) setPrep(id, (p) => ({ ...p, steps: p.steps.map((st) => (st.id === 'dates' ? withDates(st, { ...existing, ...dates }) : st)) }))
          } else {
            const trip = { ...newTrip(id, sheet.name, 'both', dates.start, dates.end, sheet.country), comment: sheet.comment }
            const draft = blankPrep(id, trip.name)
            putTrip(trip, { ...draft, steps: draft.steps.map((st) => (st.id === 'dates' ? withDates(st, trip) : st)) })
          }
          const plan = planExpenses(id, sheet.lines, expensesByTrip.get(id) ?? [])
          const day = dates.start ? shortMonth(dates.start) : ''
          const fields = ({ name, cat, amount, note, orig }: SheetTrip['lines'][number]) => ({ label: name, cat, amount, note, day, orig: orig ?? null })
          plan.create.forEach(({ id: expenseId, line }, i) =>
            fire(expensesRepo.upsert(expenseId, { ...fields(line), who: line.who, fileWho: line.who, tripId: id, at: now + i, ownerId: null })),
          )
          // Qui a payé et la répartition, corrigés dans l'appli, sont conservés tant que le classeur ne change pas.
          for (const { id: expenseId, line } of plan.update) {
            const stored = expensesByTrip.get(id)!.find((e) => e.id === expenseId)!
            fire(expensesRepo.edit(expenseId, { ...fields(line), ...payerUpdate(stored, line) }))
          }
          if (removeStale) for (const expenseId of plan.remove) fire(expensesRepo.remove(expenseId))
        }
      },
      /** Pages écrites d'un voyage (sert à ne pas effacer un voyage annoté). */
      notebookPagesOf: (tripId: string) => noteDocs.docs.filter((d) => d.tripId === tripId),
      setBudget: (tripId: string, ideal: number, limit: number) => {
        if (trips.some((t) => t.id === tripId)) fire(tripsRepo.edit(tripId, { ideal, limit, budgetSet: true }))
        setPrep(tripId, (p) => ({ ...p, ideal, limit }))
      },
      setPins: (tripId: string, change: (pins: Trip['pins']) => Trip['pins']) => {
        const trip = latestTrips.current.find((t) => t.id === tripId)
        if (!trip) return
        const pins = change(trip.pins)
        latestTrips.current = latestTrips.current.map((t) => (t.id === tripId ? { ...t, pins } : t))
        fire(tripsRepo.edit(tripId, { pins: pins.map(pinToDoc) }))
      },
      /** Chacun n'écrit que le sien : les deux réponses ne s'écrasent pas. */
      setMemory: (tripId: string, text: string) => fire(tripsRepo.edit(tripId, { memories: { [me]: text } })),
      setCurrency: (tripId: string, currency: string | null, rate: number | null) => fire(tripsRepo.edit(tripId, { currency, rate })),

      setNotebookMode: (tripId: string, mode: 'free' | 'daily' | null) => {
        if (mode) fire(notesRepo.upsert(`${tripId}_mode`, { tripId, mode, ownerId: noteOwner(tripId, `${tripId}_mode`) }))
        else fire(notesRepo.remove(`${tripId}_mode`))
      },
      /** Écrit (ou crée) une page du carnet ; l'auteur est la personne qui écrit la première. */
      savePage: (tripId: string, index: number, patch: Partial<NotebookPage>, current?: NotebookPage) =>
        fire(notesRepo.upsert(pageId(tripId, index), { tripId, index, ...patch, author: current?.author ?? me, ownerId: noteOwner(tripId, pageId(tripId, index)) })),
      /** Retire une photo de toutes les pages qui l'utilisent. */
      removePhotoFromPages: (tripId: string, photoId: string) => {
        for (const d of noteDocs.docs) {
          if (d.tripId === tripId && d.photos?.includes(photoId)) {
            fire(notesRepo.upsert(d.id, { photos: d.photos.filter((x) => x !== photoId), ownerId: d.ownerId }))
          }
        }
      },

      setPrep,
      setStep: (prepId: string, stepId: Step['id'], fn: (st: Step) => Step) =>
        setPrep(prepId, (p) => ({ ...p, steps: p.steps.map((st) => (st.id === stepId ? fn(st) : st)) })),
      /** Un voyage et sa préparation portent le même identifiant. */
      createTrip: (input: { name: string; owner: Owner; start?: string; end?: string; country?: string }, prep?: PrepTrip): string => {
        const id = prep?.id ?? newId('v')
        const trip = newTrip(id, input.name, input.owner, input.start, input.end, input.country)
        const draft = prep ?? blankPrep(id, trip.name)
        putTrip(trip, { ...draft, steps: draft.steps.map((st) => (st.id === 'dates' ? withDates(st, trip) : st)) })
        return id
      },
      updateTrip: (id: string, patch: Partial<Pick<Trip, 'name' | 'start' | 'end' | 'country' | 'continent' | 'cover' | 'drive'>> & { state?: Trip['state'] | null }) => {
        fire(tripsRepo.edit(id, patch as Partial<TripDoc>))
        if (patch.name && preps[id]) fire(prepsRepo.edit(id, { name: patch.name }))
      },
      duplicateTrip: (id: string, owner: Owner): string | null => {
        const trip = tripById(id)
        if (!trip) return null
        const copyId = newId('v')
        const copy = copyTrip(trip, copyId, owner)
        putTrip(copy, duplicatePrep(preps[id] ?? blankPrep(id, trip.name), copyId, copy.name))
        return copyId
      },
      /** Supprime le voyage et tout ce qui s'y rattache, sans attendre le réseau. */
      deleteTrip: async (id: string) => {
        fire(tripsRepo.remove(id))
        // Supprimer un document absent est refusé par les règles.
        if (preps[id]) fire(prepsRepo.remove(id))
        setOptimistic(({ [id]: _gone, ...rest }) => rest)
        setPendingTrips(({ [id]: _gone, ...rest }) => rest)
        for (const d of expenseDocs.docs) if (d.tripId === id) fire(expensesRepo.remove(d.id))
        for (const d of noteDocs.docs) if (d.tripId === id) fire(notesRepo.remove(d.id))
        // Les photos ne sont pas abonnées ici : on les liste (hors connexion, celles déjà chargées sur ce téléphone).
        try {
          for (const d of await photosRepo.listEq({ tripId: id })) fire(photosRepo.remove(d.id))
        } catch (e) {
          console.error('Photos non supprimées', e)
        }
      },

      toggleSaved: (id: number) =>
        fire(prefsRepo.arrayToggle(prefsId, 'saved', id, !prefs.saved.includes(id), priv)),
      dismiss: (id: number) => fire(prefsRepo.arrayToggle(prefsId, 'dismissed', id, true, priv)),

    }
  }, [tripDocs.docs, expenseDocs.docs, noteDocs.docs, prepDocs.docs, prefsDocs.docs, offerDocs.docs, loading, me, myUid, optimistic, pendingTrips, today])
}

export type Carnet = ReturnType<typeof useCarnetData>

const CarnetContext = createContext<Carnet | null>(null)

/** Abonne le module à ses collections une seule fois ; les écrans lisent via `useCarnet()`. */
export function CarnetProvider({ children }: { children: ReactNode }) {
  const value = useCarnetData()
  return createElement(CarnetContext.Provider, { value }, children)
}

export function useCarnet(): Carnet {
  const ctx = useContext(CarnetContext)
  if (!ctx) throw new Error('useCarnet : à utiliser sous <CarnetProvider>')
  return ctx
}

/* ---------- Photos d'un voyage ---------- */
export const MAX_PHOTOS = 20

/** Photos d'un voyage (chargées pour ce voyage seulement : chaque photo pèse jusqu'à ~900 Ko). */
export function useTripPhotos(trip: Trip) {
  const { docs, loading } = useCollection<PhotoDoc>('tripPhotos', { eq: { tripId: trip.id } })
  const photosRepo = useRepo<PhotoDoc>('tripPhotos')
  const { uidOf } = usePeople()
  const photos = useMemo<Photo[]>(
    () => [...docs].sort((a, b) => (a.at ?? 0) - (b.at ?? 0)).map((d) => ({ id: d.id, color: d.color, data: d.data, caption: d.caption, place: d.place })),
    [docs],
  )
  return {
    photos,
    loading,
    /** Ajoute des images (redimensionnées) dans la limite de 20 ; renvoie les identifiants créés et le nombre refusé. */
    add: async (files: FileList | File[] | null, place?: string): Promise<{ ids: string[]; skipped: number; failed: number; loading?: boolean }> => {
      if (loading) return { ids: [], skipped: 0, failed: 0, loading: true }
      const images = Array.from(files ?? []).filter((f) => f.type.startsWith('image/'))
      const room = Math.max(0, MAX_PHOTOS - photos.length)
      const ids: string[] = []
      let failed = 0
      for (const f of images.slice(0, room)) {
        try {
          const data = await resizeImage(f)
          const id = newId('p')
          fire(photosRepo.upsert(id, { tripId: trip.id, data, at: Date.now() + ids.length, ...(place ? { place } : {}), ownerId: ownerUid(trip.owner, uidOf) }))
          ids.push(id)
        } catch {
          failed++
        }
      }
      return { ids, skipped: Math.max(0, images.length - room), failed }
    },
    remove: (photo: Photo) => fire(photosRepo.remove(photo.id)),
    /** Rattache la photo à une étape, ou l'en détache (null). */
    setPlace: (id: string, place: string | null) => fire(photosRepo.edit(id, { place })),
    setCaption: (id: string, caption: string) => fire(photosRepo.edit(id, { caption })),
  }
}

/** L'image d'une seule photo (couverture), sans charger toute la galerie. */
export function usePhotoData(id: string | null | undefined): string | undefined {
  const photosRepo = useRepo<PhotoDoc>('tripPhotos')
  const [data, setData] = useState<{ id: string; data?: string }>()
  useEffect(() => {
    if (!id) return
    let live = true
    void photosRepo.get(id).then((d) => live && setData({ id, data: d?.data })).catch(() => {})
    return () => {
      live = false
    }
  }, [id, photosRepo])
  return data && data.id === id ? data.data : undefined
}

/* ---------- Résumé pour l'accueil du QG ---------- */
/** Texte de la carte du module sur l'accueil du QG (n'a pas besoin du fournisseur). */
export function useCarnetSummary() {
  const trips = useCollection<TripDoc>('trips')
  const preps = useCollection<PrepDoc>('tripPreps')
  const today = useToday()
  const { me } = usePerson()
  return useMemo(() => {
    const next = onsiteTrip(trips.docs.map(toTrip), today, me)
    if (!next) return { title: trips.loading ? '…' : 'Aucun voyage prévu' }
    const days = daysUntil(next, today)
    const prep = preps.docs.find((p) => p.id === next.id)
    const done = prep ? toPrep(prep).steps.filter((s) => s.status === 'ok').length : 0
    return {
      title: next.name,
      note: days > 1 ? `dans ${days} jours` : days === 1 ? 'demain' : days === 0 ? 'c’est aujourd’hui' : `${done}/9 étapes`,
    }
  }, [trips.docs, trips.loading, preps.docs, today, me])
}
