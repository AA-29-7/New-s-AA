import { useStored } from '../../shared/lib/localStore'
import { isoDate } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { usePerson } from '../../shared/person'
import { putAway, type Period } from './period'

const NONE: Record<string, string> = {}

/** Récaps vus jusqu'au bout, par personne, gardés sur ce téléphone. */
export function useSeen() {
  const { me } = usePerson()
  const today = useToday()
  const [seen, setSeen] = useStored<Record<string, string>>(`qg_recap_seen_${me}`, NONE)
  return {
    isAway: (p: Period) => putAway(p, seen[p.key], today),
    markSeen: (p: Period) => setSeen((s) => ({ ...s, [p.key]: isoDate(today) })),
  }
}
