import { useState } from 'react'
import { usePerson } from '../../../shared/person'
import { Sheet, useToast } from '../../../shared/ui'
import { progressOf, valueOn } from '../logic'
import { useHabits } from '../store'
import type { Habit } from '../types'

/**
 * Saisie d'un nombre : total du jour (quantity), ou quantité à ajouter à un objectif.
 * À monter seulement quand la feuille est ouverte.
 */
export function QuantitySheet({ habit: h, day, onClose }: { habit: Habit; day: string; onClose: () => void }) {
  const { me } = usePerson()
  const store = useHabits()
  const toast = useToast()
  const goal = h.type === 'goal'
  const checks = store.history[h.id] ?? {}
  const [text, setText] = useState(() => (goal ? '' : String(valueOn(checks, day, me) || '')))
  const n = Number(text.replace(',', '.'))
  const ok = text.trim() !== '' && Number.isFinite(n) && n >= 0

  const save = (sign: 1 | -1) => {
    if (!ok) return
    if (goal) {
      // On ne retire jamais plus que ce qui a été saisi à la main.
      const delta = Math.max(sign * n, -progressOf(store.manual[h.id] ?? {}, me))
      if (delta !== 0) store.addProgress(h, delta)
      // Le reste vient des habitudes liées : il se corrige en les décochant.
      if (sign < 0 && -delta < n) toast(`${delta ? `${-delta} retiré. ` : ''}Le reste vient des habitudes liées : décoche-les.`)
      else toast(sign > 0 ? 'Avancement ajouté' : 'Avancement corrigé')
    } else store.setValue(h, day, n)
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title={h.nom} closeLabel="Annuler">
      <p className="meta">
        {goal ? `Tu en es à ${progressOf(checks, me)} / ${h.cible} ${h.unite ?? ''}.` : `Objectif du jour : ${h.cible} ${h.unite ?? ''}.`}
      </p>
      <input
        className="field field--accent"
        type="number"
        inputMode="decimal"
        min="0"
        autoFocus
        aria-label={goal ? 'Quantité à ajouter' : 'Quantité du jour'}
        placeholder={goal ? 'Combien de plus ?' : 'Combien aujourd’hui ?'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && save(1)}
      />
      <button type="button" className="btn btn--primary btn--block" aria-disabled={!ok} onClick={() => save(1)}>
        {goal ? 'Ajouter' : 'Enregistrer'}
      </button>
      {goal && (
        <button type="button" className="btn btn--text" aria-disabled={!ok} onClick={() => save(-1)}>
          Retirer (corriger une erreur)
        </button>
      )}
    </Sheet>
  )
}
