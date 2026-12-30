import { useState } from 'react'
import { isoDate, parseIso } from '../../../shared/lib/dates'
import { nameOf, usePerson } from '../../../shared/person'
import { ProgressBar, Segment, Sticker } from '../../../shared/ui'
import { canCheck, doers, goalReached, progressOf } from '../logic'
import { QuantitySheet } from '../parts/QuantitySheet'
import { liveSteps } from '../parts/SubGoals'
import { useHabits } from '../store'
import type { Habit } from '../types'

/** Onglet Objectifs : des compteurs qui avancent, en cours ou atteints. */
export function GoalsTab({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const { me } = usePerson()
  const store = useHabits()
  const [tab, setTab] = useState<'cur' | 'done'>('cur')
  const [entry, setEntry] = useState<Habit | null>(null)
  const all = store.habits.filter((h) => h.type === 'goal')
  const reached = all.filter((h) => goalReached(h, store.history[h.id] ?? {}))
  const goals = tab === 'cur' ? all.filter((h) => !reached.includes(h)) : reached

  return (
    <div className="stack">
      <Segment
        options={[
          { value: 'cur', label: 'En cours' },
          { value: 'done', label: `Atteints · ${reached.length}` },
        ]}
        value={tab}
        onChange={setTab}
        className="hseg-goals"
        label="Objectifs"
      />
      <div className="grid-auto hgrid">
        {goals.map((g) => {
          const checks = store.history[g.id] ?? {}
          const steps = liveSteps(g)
          const programmed = store.habits.filter((h) => h.objectifId === g.id).length
          const done = steps.filter(([, s]) => s.fait).length
          return (
            <article key={g.id} className="card hgoal" data-person={g.owner}>
              <button type="button" className="hgoal__head" onClick={() => onOpen(g.id)}>
                <Sticker emoji={g.emoji} color={store.colorOf(g)} size={40} />
                <span className="row__body">
                  <span className="hgoal__title hblock">{g.nom}</span>
                  <span className="meta">
                    {g.owner === 'both' ? 'Commun' : g.owner === me ? 'Moi' : nameOf(g.owner)}
                    {g.echeance ? ` · pour le ${parseIso(g.echeance).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : ''}
                  </span>
                </span>
              </button>
              {doers(g).map((p) => {
                const n = progressOf(checks, p)
                const ratio = n / (g.cible ?? 1)
                return (
                  <div key={p} className="hgoal__line" data-person={p}>
                    <div className="spread">
                      <span className="hgoal__value">
                        {n} <span className="meta">/ {g.cible} {g.unite}</span>
                      </span>
                      <strong className="hgoal__pct person-text" data-person={p}>
                        {g.owner === 'both' ? `${nameOf(p)} · ` : ''}
                        {Math.round(Math.min(1, ratio) * 100)}&nbsp;%
                      </strong>
                    </div>
                    <ProgressBar value={ratio} large className="hgoal__bar" />
                  </div>
                )
              })}
              <button type="button" className="link-btn" onClick={() => onOpen(g.id)}>
                {steps.length + programmed === 0
                  ? '+ Sous-objectifs'
                  : [steps.length ? `Étapes ${done} / ${steps.length}` : '', programmed ? `${programmed} programmé${programmed > 1 ? 's' : ''}` : '']
                      .filter(Boolean)
                      .join(' · ')}
              </button>
              {canCheck(g, me) && (
                <button type="button" className="btn btn--secondary btn--block" onClick={() => setEntry(g)}>
                  + Avancer
                </button>
              )}
            </article>
          )
        })}
      </div>
      {goals.length === 0 && <p className="meta">{tab === 'cur' ? 'Aucun objectif en cours.' : 'Aucun objectif atteint pour l’instant.'}</p>}
      <button type="button" className="btn btn--dashed btn--block" onClick={onNew}>
        + Nouvel objectif
      </button>
      {entry && <QuantitySheet habit={entry} day={isoDate(store.today)} onClose={() => setEntry(null)} />}
    </div>
  )
}
