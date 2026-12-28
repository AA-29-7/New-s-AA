import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Chip, Ring, Sticker, cx } from '../../../shared/ui'
import { budgetStatus, canManage, eur, isIdea, isPast, plannedBudget, stepSummary, stepsDone, suggestedStep } from '../logic'
import { Gauge } from '../parts/bits'
import { BASE, ScreenHead, Soon } from '../parts/common'
import { AboutTrip } from '../parts/AboutTrip'
import { SearchLinks } from '../parts/SearchLinks'
import { TripSheet } from '../parts/TripSheet'
import { useCarnet } from '../store'
import { usePerson } from '../../../shared/person'
import type { StepStatus } from '../types'

export const STATUS_LABEL: Record<StepStatus, string> = {
  todo: 'À faire',
  wip: 'En cours',
  ia: "Proposé par l'IA",
  ok: 'Validé ✓',
}

/** Préparer : les 9 étapes d'un voyage, à remplir dans n'importe quel ordre. */
export function PrepScreen() {
  const { tripId } = useParams()
  const carnet = useCarnet()
  const navigate = useNavigate()
  const { preps, prepOrder } = carnet.state
  const soon = carnet.nextTrip?.id
  const id = tripId ?? (soon && prepOrder.includes(soon) ? soon : prepOrder[0])
  const prep = preps[id]
  const trip = carnet.tripById(id)
  const { me } = usePerson()
  const [sheet, setSheet] = useState<'new' | 'go' | null>(null)

  if (carnet.loading) return <div className="page carnet" aria-busy="true"><div className="skeleton skeleton--row" /><div className="skeleton tripskeleton" /></div>
  const create = () => setSheet('new')
  // Un voyage déjà passé s'ouvre dans « Nos voyages » : il n'y a plus rien à préparer.
  const created = (newId: string, end: string) =>
    navigate(end && isPast({ start: end, end }) ? `${BASE}/voyages/${newId}` : `${BASE}/preparer/${newId}`)
  const newSheet = <TripSheet open={sheet === 'new'} onClose={() => setSheet(null)} onSaved={created} />

  if (trip && !canManage(trip, me)) return <Navigate to={`${BASE}/voyages/${trip.id}`} replace />
  if (!prep && tripId) return <Navigate to={`${BASE}/preparer`} replace />
  if (!prep) {
    return (
      <div className="page carnet">
        <ScreenHead eyebrow="Carnet de voyage" title="Préparer" />
        <p className="muted">Aucun voyage en préparation.</p>
        <button type="button" className="btn btn--primary" onClick={create}>
          + Nouveau voyage
        </button>
        {newSheet}
      </div>
    )
  }

  const done = stepsDone(prep.steps)
  const suggested = suggestedStep(prep.steps)?.id
  const total = plannedBudget(prep)
  const level = budgetStatus(total, prep.ideal, prep.limit).level

  return (
    <div className="page carnet">
      <ScreenHead
        eyebrow="Carnet de voyage"
        title="Préparer"
        action={
          <span className="btn btn--secondary btn--compact" aria-disabled="true">
            Partager · <Soon />
          </span>
        }
      />
      <div className="chips noscroll">
        {prepOrder.map((pid) => (
          <Chip key={pid} active={pid === id} onClick={() => navigate(`${BASE}/preparer/${pid}`)}>
            {preps[pid]?.name}
          </Chip>
        ))}
        <Chip className="chip--dashed" onClick={create}>
          + Nouveau voyage
        </Chip>
      </div>

      {trip && isIdea(trip) && (
        <div className="inset spread">
          <span>Une idée, sans dates pour l’instant.</span>
          <button type="button" className="btn btn--primary btn--compact" onClick={() => setSheet('go')}>
            On part !
          </button>
        </div>
      )}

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
      <SearchLinks destination={prep.name} start={trip?.start} end={trip?.end} origin={carnet.state.origin} />

      <div className="steps">
        {prep.steps.map((s) => (
          <Link key={s.id} to={`${BASE}/preparer/${prep.id}/${s.id}`} className={cx('card card--md card--click stepcard', s.id === suggested && 'is-suggested')}>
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
      {newSheet}
      <TripSheet trip={trip} needDates open={sheet === 'go'} onClose={() => setSheet(null)} />
    </div>
  )
}
