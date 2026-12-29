import { Link } from 'react-router-dom'
import { Ring, Sticker, cx } from '../../../shared/ui'
import { budgetStatus, eur, plannedBudget, stepSummary, stepsDone, suggestedStep } from '../logic'
import { stepPath } from '../paths'
import { useCarnet } from '../store'
import type { PrepTrip, StepStatus, Trip } from '../types'
import { AboutTrip } from './AboutTrip'
import { Gauge } from './bits'
import { SearchLinks } from './SearchLinks'

export const STATUS_LABEL: Record<StepStatus, string> = {
  todo: 'À faire',
  wip: 'En cours',
  ia: "Proposé par l'IA",
  ok: 'Validé ✓',
}

/** La préparation d'un voyage : budget, envies et 9 étapes à remplir dans n'importe quel ordre. */
export function Preparation({ trip, prep }: { trip: Trip; prep: PrepTrip }) {
  const carnet = useCarnet()
  const done = stepsDone(prep.steps)
  const suggested = suggestedStep(prep.steps)?.id
  const total = plannedBudget(prep)
  const level = budgetStatus(total, prep.ideal, prep.limit).level

  return (
    <div className="stack">
      <div className="budgetbar">
        <div className="budgetbar__main">
          <div className="spread">
            <span className="budgetbar__label">Budget prévu</span>
            <strong className="budgetbar__total">{eur(total)}</strong>
          </div>
          <Gauge value={total} ideal={prep.ideal} limit={prep.limit} level={level} inverse />
        </div>
        <Ring value={done / 9} size={52}>
          {done}/9
        </Ring>
      </div>

      <AboutTrip key={prep.id} prep={prep} />
      <SearchLinks destination={prep.name} start={trip.start} end={trip.end} origin={carnet.state.origin} />

      <div className="steps">
        {prep.steps.map((s) => (
          <Link key={s.id} to={stepPath(prep.id, s.id)} className={cx('card card--md card--click stepcard', s.id === suggested && 'is-suggested')}>
            <span className="spread">
              <Sticker emoji={s.emoji} color={s.color} size={40} rotate={s.rotate} />
              <span className="stepstatus" data-status={s.status}>
                {STATUS_LABEL[s.status]}
              </span>
            </span>
            {s.id === suggested && <span className="stepcard__suggested">Suggérée</span>}
            <span className="stepcard__title">{s.title}</span>
            <span className="meta stepcard__sum">{stepSummary(s, prep)}</span>
            <span className="meta stepcard__mode">{s.mode === 'auto' ? '✦ Automatique' : '✎ Manuel'}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
