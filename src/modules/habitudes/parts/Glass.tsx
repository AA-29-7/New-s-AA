import { usePerson } from '../../../shared/person'
import { useToast } from '../../../shared/ui'
import { addSip, sipOf } from '../drink'
import { valueOn } from '../logic'
import { useHabits } from '../store'
import type { Habit } from '../types'

/** Verre qui se remplit à chaque toucher. Plein, l'habitude est faite. */
export function Glass({ habit: h, day, value, disabled }: { habit: Habit; day: string; value: number; disabled: boolean }) {
  const { me } = usePerson()
  const store = useHabits()
  const toast = useToast()
  const target = h.cible ?? 1
  const full = value >= target

  return (
    <button
      type="button"
      className="hglass"
      disabled={disabled || full}
      aria-label={full ? `${h.nom} : verre plein` : `${h.nom} : ajouter ${sipOf(h).toLocaleString('fr-FR')} ${h.unite ?? ''}`}
      onClick={(e) => {
        e.stopPropagation()
        const next = addSip(valueOn(store.history[h.id] ?? {}, day, me), sipOf(h), target)
        store.setValue(h, day, next)
        if (next >= target) toast('Verre plein, bravo ! 🎉')
      }}
    >
      <span className="hglass__cup">
        <span className="hglass__water" style={{ height: `${Math.min(1, value / target) * 100}%` }} />
      </span>
    </button>
  )
}
