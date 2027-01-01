import { useState } from 'react'
import { DraftInput, Sheet } from '../../shared/ui'
import { canActivate, liveSteps, type Objective } from './logic'
import type { VisionStore } from './store'

/** Tout ce qui se règle sur un objectif : textes, étapes, en cours ou réserve, suppression. */
export function ObjectiveSheet({ o, store, onClose }: { o: Objective; store: VisionStore; onClose: () => void }) {
  const [sure, setSure] = useState(false)
  const full = !o.active && !canActivate(store.objectives)
  const field = (key: 'name' | 'domain' | 'when' | 'reward', label: string) => (
    <label className="vision__label">
      {label}
      <DraftInput
        className="field"
        value={o[key]}
        aria-label={label}
        // Sans nom, un objectif n'aurait plus de titre : on garde l'ancien.
        onCommit={(v) => (key !== 'name' || v.trim()) && store.update(o.id, { [key]: v.trim() })}
      />
    </label>
  )
  return (
    <Sheet open onClose={onClose} title="Modifier l’objectif">
      {field('name', 'Nom')}
      {field('domain', 'Domaine')}
      {field('when', 'Pour quand')}
      {field('reward', '🎁 Ma récompense')}
      {liveSteps(o).map(([id, step]) => (
        <div className="vision__row" key={id}>
          <DraftInput className="field" value={step.text} aria-label="Étape" onCommit={(v) => v.trim() && store.setStep(o, id, { ...step, text: v.trim() })} />
          <button type="button" className="btn btn--text" aria-label={`Retirer ${step.text}`} onClick={() => store.setStep(o, id, { ...step, removed: true })}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--surface btn--block" disabled={full} onClick={() => store.update(o.id, { active: !o.active })}>
        {o.active ? 'Mettre en réserve' : full ? 'Déjà trois objectifs en cours' : 'Mettre en cours'}
      </button>
      {sure ? (
        <button
          type="button"
          className="btn btn--danger btn--block"
          onClick={() => {
            void store.remove(o)
            onClose()
          }}
        >
          Oui, supprimer avec ses photos
        </button>
      ) : (
        <button type="button" className="btn btn--text" onClick={() => setSure(true)}>
          Supprimer cet objectif
        </button>
      )}
    </Sheet>
  )
}
