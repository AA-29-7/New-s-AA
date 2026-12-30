import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react'
import { repo, useCollection, usePeople, useRepo, type BaseDoc } from '../../lib/data'
import { useStored } from '../../shared/lib/localStore'
import { useToday } from '../../shared/lib/useToday'
import { isoDate } from '../../shared/lib/dates'
import { PERSONS, usePerson, type Owner, type Person } from '../../shared/person'
import type { DemoSeeder } from '../../shared/seed/DemoSeed'
import { DEMO_CATEGORIES, DEMO_HABITS, seedHistory } from './data/demo'
import { canCheckDate, doers, doneOn, valueOn, withGoalProgress } from './logic'
import type { Category, Habit, History, Step } from './types'

/** `habits/<id>` : le propriétaire est porté par `ownerId` (null = commune). */
type HabitDoc = Omit<Habit, 'id' | 'owner'> & BaseDoc
type CategoryDoc = Omit<Category, 'id'> & BaseDoc
/** `habitChecks/<habitId>_<uid>_<date>` : une coche, écrite par la personne qui coche. */
interface CheckDoc extends BaseDoc {
  habitId: string
  date: string
  valeur: number
}

/** Ce que les formulaires fournissent pour créer ou modifier une habitude. */
export type HabitInput = Omit<Habit, 'id' | 'createdAt' | 'archivedAt'>

type Mode = 'who' | 'theme'
const MODE_KEY = 'qg_habits_mode'

const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
/** Écritures lancées sans attendre : hors connexion, la promesse ne se résout qu'au retour du réseau. */
const fire = (p: Promise<unknown>) => void p.catch((e) => console.error('Écriture refusée', e))
const byId = <T extends { id: string }>(a: T, b: T) => a.id.localeCompare(b.id, 'fr', { numeric: true })
/** Données de la fiche, sans le propriétaire (porté par `ownerId`). */
const fields = ({ owner: _owner, ...rest }: HabitInput) => rest

/** Habitudes, catégories et coches, synchronisées en temps réel entre les deux personnes. */
export function useHabitsData() {
  const { me } = usePerson()
  const { people, uidOf } = usePeople()
  const today = useToday()
  const [mode, setMode] = useStored<Mode>(MODE_KEY, 'who')

  const habitDocs = useCollection<HabitDoc>('habits')
  const categoryDocs = useCollection<CategoryDoc>('habitCategories')
  const checkDocs = useCollection<CheckDoc>('habitChecks')
  const habitsRepo = useRepo<HabitDoc>('habits')
  const categoriesRepo = useRepo<CategoryDoc>('habitCategories')
  const checksRepo = useRepo<CheckDoc>('habitChecks')

  /** Toutes les habitudes, archivées comprises (leurs points restent). */
  const allHabits = useMemo<Habit[]>(
    () =>
      habitDocs.docs
        // Un document de l'ancien modèle (sans type) est ignoré.
        .filter((d) => !!d.type)
        .map((d) => ({ ...d, owner: (d.ownerId == null ? 'both' : people[d.ownerId]) as Owner }))
        .filter((h) => !!h.owner)
        .sort(byId),
    [habitDocs.docs, people],
  )
  const habits = useMemo(() => allHabits.filter((h) => !h.archivedAt), [allHabits])
  const categories = useMemo<Category[]>(() => categoryDocs.docs.map((d) => ({ ...d }) as Category).sort(byId), [categoryDocs.docs])

  const { history, pending } = useMemo(() => {
    const history: History = {}
    const pending = new Set<string>()
    for (const d of checkDocs.docs) {
      const person = d.ownerId ? people[d.ownerId] : undefined
      if (!person) continue
      if (d.pending) pending.add(`${d.habitId}_${person}_${d.date}`)
      const byDay = (history[d.habitId] ??= {})
      ;(byDay[d.date] ??= {})[person] = d.valeur
    }
    return { history, pending }
  }, [checkDocs.docs, people])

  // `history` porte les coches telles qu'écrites ; les écrans lisent `shown`.
  const shown = useMemo(() => withGoalProgress(allHabits, history), [allHabits, history])

  const loading = habitDocs.loading || categoryDocs.loading || checkDocs.loading

  return useMemo(() => {
    const myUid = uidOf(me)!
    const categoryOf = (h: Habit) => categories.find((c) => c.id === h.categoryId)

    /** Écrit ma coche d'un jour ; 0 la supprime. */
    const setValue = (h: Habit, iso: string, valeur: number) => {
      if (!canCheckDate(h, iso, today) || !(h.owner === 'both' || h.owner === me)) return
      const id = `${h.id}_${myUid}_${iso}`
      if (valeur !== 0) fire(checksRepo.upsert(id, { habitId: h.id, date: iso, valeur }))
      else if (history[h.id]?.[iso]?.[me] !== undefined) fire(checksRepo.remove(id))
    }

    return {
      habits,
      allHabits,
      categories,
      history: shown,
      /** Sans l'apport des habitudes liées. */
      manual: history,
      mode,
      today,
      loading,
      categoryOf,
      /** Fond de la gommette : celui de la catégorie, sinon celui de l'habitude. */
      colorOf: (h: Habit) => categoryOf(h)?.color ?? h.color,
      /** La coche de `p` est partie sur ce téléphone mais pas encore sur le serveur. */
      isPending: (habitId: string, p: Person, iso: string) => pending.has(`${habitId}_${p}_${iso}`),
      setValue,
      /** Coche ou décoche en un geste (quantity : remplit la cible). */
      toggle: (h: Habit, iso: string) =>
        setValue(h, iso, doneOn(h, history[h.id] ?? {}, iso, me) ? 0 : h.type === 'quantity' ? (h.cible ?? 1) : 1),
      /** Ajoute (ou retire) au compteur d'un objectif, sur la coche du jour. */
      addProgress: (h: Habit, delta: number) => {
        const iso = isoDate(today)
        setValue(h, iso, valueOn(history[h.id] ?? {}, iso, me) + delta)
      },
      /** Ajoute, coche ou retire un sous-objectif (chaque étape est écrite à part). */
      setStep: (goal: Habit, stepId: string, step: Step) => fire(habitsRepo.update(goal.id, { etapes: { [stepId]: step } })),
      newStepId: () => newId('e'),
      createHabit: (input: HabitInput) => {
        fire(habitsRepo.upsert(newId('h'), { ...fields(input), createdAt: isoDate(today), ownerId: input.owner === 'both' ? null : uidOf(input.owner) }))
      },
      /** Le type et le propriétaire ne changent pas après la création. */
      updateHabit: (id: string, patch: Partial<HabitInput>) => {
        const { owner: _owner, type: _type, ...rest } = patch
        fire(habitsRepo.update(id, rest))
      },
      archive: (h: Habit) => fire(habitsRepo.update(h.id, { archivedAt: isoDate(today) })),
      addCategory: (c: Omit<Category, 'id'>) => {
        const id = newId('c')
        fire(categoriesRepo.upsert(id, { ...c, ownerId: null }))
        return id
      },
      setMode: (m: Mode) => setMode(m),
    }
  }, [habits, allHabits, categories, history, shown, mode, today, loading, me, pending, uidOf, habitsRepo, categoriesRepo, checksRepo, setMode])
}

export type HabitsStore = ReturnType<typeof useHabitsData>

const HabitsContext = createContext<HabitsStore | null>(null)

/** Un seul jeu d'abonnements pour tout l'écran (lignes, onglets et feuilles le partagent). */
export function HabitsProvider({ children }: { children: ReactNode }) {
  return createElement(HabitsContext.Provider, { value: useHabitsData() }, children)
}

export function useHabits(): HabitsStore {
  const ctx = useContext(HabitsContext)
  if (!ctx) throw new Error('useHabits : à utiliser sous <HabitsProvider>')
  return ctx
}

/**
 * Démo (VITE_SEED_DEMO seulement). Chacun ne peut écrire que ses propres documents :
 * chaque personne sème ses habitudes et ses coches ; la première à arriver sème aussi
 * les catégories et les habitudes communes. Sans écrasement (createIfMissing).
 */
export const habitsSeeder: DemoSeeder = {
  name: 'habitudes',
  async run({ scope, uidOf }) {
    const me = PERSONS.find((p) => uidOf(p) === scope.uid)
    if (!me) return
    const habits = repo<HabitDoc>('habits', scope)
    const categories = repo<CategoryDoc>('habitCategories', scope)
    const checks = repo<CheckDoc>('habitChecks', scope)
    const today = new Date()

    const toDoc = ({ id: _id, owner, ...h }: Habit) => ({ ...h, ownerId: owner === 'both' ? null : uidOf(owner) })
    await Promise.all(DEMO_CATEGORIES.map(({ id, ...c }) => categories.createIfMissing(id, { ...c, ownerId: null })))
    const demo = DEMO_HABITS(today)
    // Pas createIfMissing : il écrirait sa propre date `createdAt` à la place de la nôtre.
    await Promise.all(
      demo
        .filter((h) => h.owner === 'both' || h.owner === me)
        .map(async (h) => {
          if (!(await habits.existsOnServer(h.id))) await habits.upsert(h.id, toDoc(h))
        }),
    )
    const history = seedHistory(today)
    const writes = demo
      .filter((h) => doers(h).includes(me))
      .flatMap((h) =>
        Object.entries(history[h.id] ?? {}).flatMap(([date, byPerson]) => {
          const valeur = byPerson[me]
          return valeur ? [checks.createIfMissing(`${h.id}_${scope.uid}_${date}`, { habitId: h.id, date, valeur })] : []
        }),
      )
    await Promise.all(writes)
  },
}
