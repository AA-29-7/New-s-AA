import { useState } from 'react'
import { parseIso } from '../../../shared/lib/dates'
import { nameOf, usePerson } from '../../../shared/person'
import { CheckCircle, Sticker, cx, useOnline } from '../../../shared/ui'
import { isDrink } from '../drink'
import { canCheck, canCheckDate, doneOn, streakOf, valueOn, weekCount, weekStart, weekday } from '../logic'
import { useHabits } from '../store'
import type { Habit } from '../types'
import { Glass } from './Glass'
import { QuantitySheet } from './QuantitySheet'
import { Streak } from './Streak'

/** 0,25 et non 0.25. */
const fr = (n: number) => n.toLocaleString('fr-FR')

/**
 * Ligne d'habitude : seule la case coche, toucher la ligne ouvre la fiche.
 * Chez l'autre, la case est en lecture seule.
 */
export function HabitRow({ habit: h, day, first, onOpen, compact }: { habit: Habit; day: string; first?: boolean; onOpen?: () => void; compact?: boolean }) {
  const { me, other } = usePerson()
  const store = useHabits()
  const online = useOnline()
  const [entry, setEntry] = useState(false)
  const mine = canCheck(h, me)
  const who = mine ? me : other
  const checks = store.history[h.id] ?? {}
  const done = doneOn(h, checks, day, who)
  const editable = mine && canCheckDate(h, day, store.today)
  const date = parseIso(day)

  const meta: string[] = []
  if (h.owner === me) meta.push('À moi')
  else if (h.owner === 'both')
    meta.push(
      h.type === 'quantity'
        ? `${nameOf(other)} : ${fr(valueOn(checks, day, other))}`
        : `${nameOf(other)} ${doneOn(h, checks, day, other) ? 'l’a fait' : 'pas encore'}`,
    )
  else meta.push(nameOf(other))
  if (h.type === 'weekly') {
    meta.push(`${weekCount(checks, weekStart(date), who)} / ${h.cible} cette semaine`)
    if (h.joursSouhaites?.[weekday(date)]) meta.push('jour souhaité')
  }
  const goal = h.objectifId ? store.habits.find((x) => x.id === h.objectifId) : undefined
  if (goal) meta.push(`🎯 ${goal.nom}`)
  const quantity = `${fr(valueOn(checks, day, who))} / ${fr(h.cible ?? 1)} ${h.unite ?? ''}`

  return (
    <>
      <div
        className={cx('row hrow', first && 'row--first', compact && 'hrow--compact')}
        onClick={onOpen}
        role={onOpen ? 'button' : undefined}
        tabIndex={onOpen ? 0 : undefined}
        onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && onOpen?.()}
      >
        <CheckCircle
          checked={done}
          size={compact ? 28 : 30}
          person={who}
          disabled={!editable}
          label={`${h.nom} : ${done ? 'fait' : 'à faire'}`}
          // Une quantité entamée ne s'efface pas d'un geste : on la corrige à la main.
          onToggle={() => (h.type === 'quantity' && !done && valueOn(checks, day, who) > 0 ? setEntry(true) : store.toggle(h, day))}
        />
        {!compact && <Sticker emoji={h.emoji} color={store.colorOf(h)} size={34} />}
        <div className="row__body">
          <div className={cx('row__title', done && 'row__title--done')}>{h.nom}</div>
          <div className="meta">{meta.join(' · ')}</div>
          {!online && store.isPending(h.id, who, day) && <div className="meta">en attente d’envoi</div>}
        </div>
        {h.type === 'quantity' && (
          // Boisson : le verre, et le chiffre dessous pour corriger.
          <div className={cx(isDrink(h.unite) && 'hdrink')}>
            {isDrink(h.unite) && <Glass habit={h} day={day} value={valueOn(checks, day, who)} disabled={!editable} />}
            <button
              type="button"
              className="hqty"
              disabled={!editable}
              onClick={(e) => {
                e.stopPropagation()
                setEntry(true)
              }}
            >
              {quantity}
            </button>
          </div>
        )}
        <Streak habit={h} n={streakOf(h, checks, store.today).current} />
      </div>
      {entry && <QuantitySheet habit={h} day={day} onClose={() => setEntry(false)} />}
    </>
  )
}
