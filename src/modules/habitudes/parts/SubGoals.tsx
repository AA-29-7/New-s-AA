import { useEffect, useState } from 'react'
import { isoDate } from '../../../shared/lib/dates'
import { usePerson } from '../../../shared/person'
import { CheckCircle, Sticker, Switch, cx } from '../../../shared/ui'
import { canCheck } from '../logic'
import { useHabits } from '../store'
import type { Habit, Step } from '../types'

export const liveSteps = (goal: Habit) =>
  Object.entries(goal.etapes ?? {})
    .filter(([, s]) => !s.retire)
    .sort(([a], [b]) => a.localeCompare(b))

/** Réglage « cette habitude fait-elle avancer l'objectif, et de combien ». */
export function Contribution({ apport, unit, onChange, disabled }: { apport: number; unit: string; onChange: (n: number) => void; disabled?: boolean }) {
  const [text, setText] = useState(String(apport || 1))
  const n = Number(text.replace(',', '.'))
  // La valeur a pu changer sur l'autre téléphone.
  useEffect(() => setText(String(apport || 1)), [apport])
  /** Enregistré en quittant le champ : taper « 25 » ne passe pas par « 2 ». */
  const commit = () => {
    if (n > 0) {
      if (n !== apport) onChange(n)
    } else setText(String(apport || 1))
  }
  return (
    <div className="hsub__apport">
      <div className="spread">
        <span className="meta">{disabled && apport === 0 ? 'Ne fait pas avancer l’objectif' : 'Fait avancer l’objectif'}</span>
        {!disabled && <Switch checked={apport > 0} onChange={(on) => onChange(on ? (n > 0 ? n : 1) : 0)} label="Fait avancer l’objectif" />}
      </div>
      {apport > 0 && (
        <label className="meta">
          +{' '}
          <input
            className="field hsub__num"
            type="number"
            inputMode="decimal"
            min="0"
            disabled={disabled}
            aria-label="Avancement par coche"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
          />{' '}
          {unit} par coche
        </label>
      )}
    </div>
  )
}

/** Sous-objectifs d'un objectif : étapes à faire une fois, et habitudes programmées. */
export function SubGoals({ goal, onOpen, onProgram }: { goal: Habit; onOpen: (id: string) => void; onProgram: (name: string, stepId?: string) => void }) {
  const { me } = usePerson()
  const store = useHabits()
  const [name, setName] = useState('')
  const editable = canCheck(goal, me)
  const steps = liveSteps(goal)
  // Archivées comprises : ce qu'elles ont apporté reste dans le compteur.
  const linked = store.allHabits.filter((h) => h.objectifId === goal.id)
  const set = (id: string, step: Step) => store.setStep(goal, id, step)

  const add = () => {
    if (!name.trim()) return
    set(store.newStepId(), { nom: name.trim(), fait: '' })
    setName('')
  }

  return (
    <>
      <div className="eyebrow">Sous-objectifs</div>
      <div>
        {linked.map((h, i) => (
          <div key={h.id} className={cx('row hsub', i === 0 && 'row--first')}>
            <Sticker emoji={h.emoji} color={store.colorOf(h)} size={34} />
            <div className="row__body">
              {h.archivedAt ? (
                <strong>{h.nom}</strong>
              ) : (
                <button type="button" className="link-btn hsub__name" onClick={() => onOpen(h.id)}>
                  {h.nom}
                </button>
              )}
              <span className="meta hblock">{h.archivedAt ? 'Archivée : ce qu’elle a apporté reste compté' : 'Programmé dans « Aujourd’hui »'}</span>
              {!h.archivedAt && (
                <Contribution apport={h.apport ?? 0} unit={goal.unite ?? ''} disabled={!editable} onChange={(apport) => store.updateHabit(h.id, { apport })} />
              )}
            </div>
          </div>
        ))}
        {steps.map(([id, s], i) => (
          <div key={id} className={cx('row hsub', i === 0 && linked.length === 0 && 'row--first')}>
            <CheckCircle
              checked={!!s.fait}
              size={28}
              disabled={!editable}
              label={`${s.nom} : ${s.fait ? 'fait' : 'à faire'}`}
              onToggle={() => set(id, { ...s, fait: s.fait ? '' : isoDate(store.today) })}
            />
            <span className={cx('row__body', !!s.fait && 'row__title--done')}>{s.nom}</span>
            {editable && !s.fait && (
              <button type="button" className="link-btn" onClick={() => onProgram(s.nom, id)}>
                Programmer
              </button>
            )}
            {editable && (
              <button type="button" className="link-btn" aria-label={`Retirer ${s.nom}`} onClick={() => set(id, { ...s, retire: true })}>
                ✕
              </button>
            )}
          </div>
        ))}
        {steps.length + linked.length === 0 && <p className="meta">Aucun sous-objectif.</p>}
      </div>
      {editable && (
        <>
          <div className="hsub__add">
            <input
              className="field"
              placeholder="Nouveau sous-objectif"
              aria-label="Nouveau sous-objectif"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()}
            />
            <button type="button" className="btn btn--secondary" aria-disabled={!name.trim()} onClick={add}>
              Ajouter
            </button>
          </div>
          <button type="button" className="btn btn--dashed btn--block" onClick={() => onProgram('')}>
            + Programmer une habitude
          </button>
        </>
      )}
    </>
  )
}
