import { useState, type FormEvent } from 'react'
import { useToday } from '../../shared/lib/useToday'
import { ProgressBar } from '../../shared/ui'
import { Hero } from './Hero'
import { ImportSheet } from './ImportSheet'
import { useLinks } from './links'
import { canActivate, LEVEL_NAMES, LEVELS, levelOf, points, type Objective } from './logic'
import { ObjectiveCard } from './ObjectiveCard'
import { ObjectiveSheet } from './ObjectiveSheet'
import { useVision } from './store'
import { Words } from './Words'
import './vision.css'

/** Module Vision, monté sur /vision/*. */
export function VisionModule() {
  const store = useVision()
  const year = useToday().getFullYear()
  const [name, setName] = useState('')
  const [importing, setImporting] = useState(false)
  const [open, setOpen] = useState<string>()
  const { objectives, loading } = store
  const links = useLinks()

  const active = objectives.filter((o) => o.active)
  const reserve = objectives.filter((o) => !o.active)
  const total = points(objectives.map((o) => ({ o, linked: links.of(o) })))
  const level = levelOf(total)
  // Un total partiel ferait voir un niveau perdu le temps du chargement.
  const counting = loading || (links.loading && objectives.some((o) => o.link))
  const edited = reserve.find((o) => o.id === open)

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    store.create(name.trim())
    setName('')
  }
  const card = (o: Objective) => (
    <ObjectiveCard key={o.id} o={o} store={store} linked={links.of(o)} linking={!!o.link && links.loading} options={links.options} />
  )

  return (
    <div className="page vision">
      <header className="page__head">
        <div className="eyebrow">Privé</div>
        <h1>Vision {Math.max(2027, year)}</h1>
      </header>
      <Words store={store} />
      {!counting && (
        <section className="card vision__level">
          <Hero level={level.index} />
          <div>
            <div className="eyebrow">Niveau {level.index + 1}</div>
            <h2 className="vision__name">{LEVEL_NAMES[level.index]}</h2>
            <ProgressBar value={level.next ? (total - LEVELS[level.index]) / (level.next - LEVELS[level.index]) : 1} />
            <p className="meta">
              {total} points{level.next ? ` · encore ${level.next - total} avant « ${LEVEL_NAMES[level.index + 1]} »` : ' · rôle maximal'}
            </p>
          </div>
        </section>
      )}

      {store.error && <p className="banner" role="alert">La vision n’a pas pu être chargée. Réessaie dans un instant.</p>}
      {!loading && objectives.length === 0 && <p className="meta">Commence par « Importer », ou ajoute un premier objectif.</p>}
      <div className="vision__cards">{active.map(card)}</div>

      <form className="vision__add" onSubmit={add}>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nouvel objectif…" aria-label="Nouvel objectif" />
        <button type="submit" className="btn btn--surface btn--compact" disabled={loading}>
          Ajouter
        </button>
      </form>

      {reserve.length > 0 && (
        <details className="card vision__reserve">
          <summary>En réserve ({reserve.length})</summary>
          <ul>
            {reserve.map((o) => (
              <li key={o.id} className="vision__row">
                <button type="button" className="btn btn--text" onClick={() => setOpen(o.id)}>
                  {o.finished ? '🎬 ' : ''}
                  {o.name}
                </button>
                <button type="button" className="btn btn--surface btn--compact" disabled={loading || !canActivate(objectives)} onClick={() => store.update(o.id, { active: true })}>
                  Mettre en cours
                </button>
              </li>
            ))}
          </ul>
          {!canActivate(objectives) && <p className="meta">Trois en cours au plus : mets-en un de côté d’abord.</p>}
        </details>
      )}

      <button type="button" className="btn btn--text" disabled={loading} onClick={() => setImporting(true)}>
        Importer
      </button>
      {importing && <ImportSheet store={store} onClose={() => setImporting(false)} />}
      {edited && <ObjectiveSheet o={edited} store={store} options={links.options} onClose={() => setOpen(undefined)} />}
    </div>
  )
}

export function useVisionSummary() {
  const { words, objectives, loading } = useVision()
  const active = objectives.filter((o) => o.active && !o.finished).length
  return { title: words[0] ?? 'Ma vision', note: loading ? undefined : `${active} en cours` }
}
