/** Liens en lecture seule vers un objectif d'Habitudes ou un voyage du Carnet. Rien n'est écrit chez eux. */
import { useMemo } from 'react'
import { useCollection } from '../../lib/data'
import { useToday } from '../../shared/lib/useToday'
import { usePerson } from '../../shared/person'
import { toPrep, toTrip, type PrepDoc, type TripDoc } from '../carnet/docs'
import { daysUntil } from '../carnet/logic'
import { habitLink } from './habitLink'
import { useHabitsData } from '../habitudes/store'
import type { Linked, Objective } from './logic'

export type LinkView = Linked & { label: string; detail: string; to: string; habits: string[] }
export type Option = { kind: 'habit' | 'trip'; id: string; label: string }

export function useLinks() {
  const { me } = usePerson()
  const today = useToday()
  const habits = useHabitsData()
  const trips = useCollection<TripDoc>('trips')
  const preps = useCollection<PrepDoc>('tripPreps')

  return useMemo(() => {
    // Archivé, un objectif ou un voyage garde ce qu'il a apporté ; on ne le propose juste plus.
    // Supprimé ou annulé, la Vision revient à ses propres étapes.
    const goals = habits.allHabits.filter((h) => h.type === 'goal' && (h.owner === me || h.owner === 'both'))
    const journeys = trips.docs.map(toTrip).filter((t) => t.state !== 'annule')
    const options: Option[] = [
      ...goals.filter((g) => !g.archivedAt).map((g) => ({ kind: 'habit' as const, id: g.id, label: `${g.emoji} ${g.nom}` })),
      ...journeys.filter((t) => !t.state).map((t) => ({ kind: 'trip' as const, id: t.id, label: `🧳 ${t.name}` })),
    ]
    const loading = habits.loading || trips.loading || preps.loading

    /** Rien si la source a disparu : l'objectif reprend ses propres étapes. */
    const of = ({ link }: Objective): LinkView | undefined => {
      if (!link || loading) return
      if (link.kind === 'habit') {
        const g = goals.find((x) => x.id === link.id)
        if (!g) return
        const l = habitLink(g, habits.allHabits, habits.history, habits.manual, me)
        const unit = g.cible ? (g.unite ?? '') : `étape${l.done > 1 ? 's' : ''}`
        return {
          ...l,
          label: `🎯 Objectif « ${g.nom} »`,
          detail: l.total ? `${l.done} sur ${l.total} ${unit} · suivi dans Habitudes` : 'Suivi dans Habitudes, sans étape pour l’instant',
          to: '/habitudes/objectifs',
          habits: habits.habits.filter((h) => h.objectifId === g.id).map((h) => `${h.emoji} ${h.nom}`),
        }
      }
      const t = journeys.find((x) => x.id === link.id)
      if (!t) return
      const prep = preps.docs.find((p) => p.id === t.id)
      const steps = prep ? toPrep(prep).steps : []
      const done = steps.filter((s) => s.status === 'ok').length
      const days = t.start ? daysUntil(t, today) : undefined
      const when = days === undefined || days < 0 ? '' : days === 0 ? 'Départ aujourd’hui · ' : `Dans ${days} jour${days > 1 ? 's' : ''} · `
      return {
        done,
        total: steps.length,
        steps: done,
        habitChecks: 0,
        // Le Carnet ne date pas ses avancées : pas de relance sur un voyage.
        lastOn: '9999-12-31',
        label: `🧳 Voyage « ${t.name} » dans le Carnet`,
        detail: `${when}${steps.length ? `préparation : ${done} sur ${steps.length}` : 'préparation pas commencée'}`,
        to: `/carnet/voyages/${t.id}`,
        habits: [],
      }
    }
    return { options, of, loading }
  }, [habits, trips.docs, trips.loading, preps.docs, preps.loading, today, me])
}
