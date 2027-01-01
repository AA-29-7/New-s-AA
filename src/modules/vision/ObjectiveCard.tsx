import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, ProgressBar, useToast } from '../../shared/ui'
import type { LinkView, Option } from './links'
import { liveSteps, nextSteps, progress, stalled, type Objective, type VisionStep } from './logic'
import { ObjectiveSheet } from './ObjectiveSheet'
import { usePhotos, type VisionStore } from './store'
import { sweetWord } from './words'

function Photos({ id, name }: { id: string; name: string }) {
  const { photos, known, set, remove } = usePhotos(id)
  const toast = useToast()
  const pick = (slot: number) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void set(slot, file).catch(() => toast('Cette image n’a pas pu être ajoutée.'))
  }
  return (
    <div className="vision__photos">
      {photos.map((data, slot) => (
        <div className="vision__photo" key={slot}>
          <label>
            {data ? <img src={data} alt={`${name}, photo ${slot + 1}`} /> : <span>{known ? '+ photo' : '…'}</span>}
            <input type="file" accept="image/*" className="vision__file" disabled={!known} onChange={pick(slot)} aria-label={`Photo ${slot + 1} de ${name}`} />
          </label>
          {data && (
            <button type="button" className="vision__unphoto" onClick={() => remove(slot)} aria-label={`Retirer la photo ${slot + 1}`}>
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

export function ObjectiveCard({ o, store, linked, linking, options }: {
  o: Objective
  store: VisionStore
  linked?: LinkView
  /** Le lien charge encore : on ne montre pas une barre fausse. */
  linking?: boolean
  options: Option[]
}) {
  const [editing, setEditing] = useState(false)
  const [all, setAll] = useState(false)
  const [text, setText] = useState('')
  const toast = useToast()
  const bar = progress(o, linked)
  const own = liveSteps(o)
  const shown: [string, VisionStep][] = all ? own : nextSteps(o)

  const tick = (id: string, step: VisionStep) => {
    const done = !step.done
    store.setStep(o, id, { ...step, done, ...(done ? { doneOn: store.day } : {}) })
    if (done) toast(sweetWord(bar.done))
  }
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    store.addStep(o, text.trim())
    setText('')
  }

  return (
    <article className="card vision__card">
      <div className="vision__head">
        <div>
          {o.domain && <div className="eyebrow">{o.domain}</div>}
          <h2 className="vision__name">{o.name}</h2>
          {o.when && <p className="meta">{o.when}</p>}
        </div>
        <button type="button" className="btn btn--text" disabled={store.loading} onClick={() => setEditing(true)}>
          Modifier
        </button>
      </div>
      <Photos id={o.id} name={o.name} />
      {!linking && (
        <>
          <ProgressBar value={bar.ratio} />
          <p className="meta">{linked ? linked.detail : bar.total ? `${bar.done} étape${bar.done > 1 ? 's' : ''} sur ${bar.total}` : 'Ajoute une première petite étape.'}</p>
        </>
      )}
      {linked && (
        <>
          <Link to={linked.to} className="vision__link">
            <span>{linked.label}</span>
            <span aria-hidden="true">›</span>
          </Link>
          {linked.habits.length > 0 && <p className="meta">Le font avancer : {linked.habits.join(', ')}</p>}
        </>
      )}
      {!linked && !linking && (
        <>
          <ul className="vision__steps">
            {shown.map(([id, step]) => (
              <li key={id} className="vision__step" data-done={step.done || undefined}>
                <CheckCircle checked={step.done} label={step.text} disabled={store.loading} onToggle={() => tick(id, step)} />
                <span>{step.text}</span>
              </li>
            ))}
          </ul>
          {own.length > shown.length || all ? (
            <button type="button" className="btn btn--text" onClick={() => setAll(!all)}>
              {all ? 'Replier' : `Voir les ${own.length} étapes`}
            </button>
          ) : null}
          <form className="vision__add" onSubmit={add}>
            <input className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} placeholder="Une petite étape…" aria-label={`Nouvelle étape de ${o.name}`} />
            <button type="submit" className="btn btn--surface btn--compact" aria-label="Ajouter l’étape" disabled={store.loading}>
              +
            </button>
          </form>
        </>
      )}
      {!o.finished && bar.ratio < 1 && stalled(o, store.day, linked?.lastOn) && !linking && (
        <p className="vision__sweet">Rien ne presse. Et si on découpait une toute petite étape, juste pour reprendre ?</p>
      )}
      {!o.finished && !linking && bar.total > 0 && bar.ratio >= 1 && (
        <button type="button" className="btn btn--primary btn--block" disabled={store.loading} onClick={() => {
          store.update(o.id, { finished: true })
          toast(o.reward ? `🎬 C’est dans la boîte ! Récompense : ${o.reward}` : '🎬 C’est dans la boîte !')
        }}>
          C’est dans la boîte 🎬
        </button>
      )}
      {o.finished && <p className="vision__sweet">🎬 C’est dans la boîte !</p>}
      {o.reward && <p className="vision__reward">🎁 {o.reward}</p>}
      {editing && <ObjectiveSheet o={o} store={store} options={options} onClose={() => setEditing(false)} />}
    </article>
  )
}
