import { useToday } from '../../../shared/lib/useToday'
import { StreakPill } from '../../../shared/ui'
import { isWritten, streak } from '../logic'
import type { DayPage } from '../types'

/** Rien quand la série est à zéro : aucun message quand elle s'arrête. */
export function Streak({ pages }: { pages: Record<string, DayPage> }) {
  const today = useToday()
  const days = streak(new Set(Object.values(pages).filter(isWritten).map((p) => p.date)), today)
  return days ? <StreakPill days={days} /> : null
}
