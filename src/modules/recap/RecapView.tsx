import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { PERSONS, nameOf } from '../../shared/people'
import { Sticker, cx } from '../../shared/ui/basics'
import { isDone } from '../habitudes/bingo'
import type { Card, Visual } from './cards'

type Photos = Extract<Visual, { type: 'photos' }>

function VisualBlock({ visual, photos }: { visual: Visual; photos: (v: Photos) => ReactNode }) {
  if (visual.type === 'photos') return <>{photos(visual)}</>
  if (visual.type === 'list') {
    return (
      <dl className="recap__list">
        {visual.rows.map((r, i) => (
          <div key={i}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
    )
  }
  return (
    <>
      <div className="recap__bingo">
        {visual.cells.map((c, i) => {
          const by = PERSONS.filter((p) => isDone(visual.done[p][i]))
          return (
            <div key={i} className="recap__cell" role="img" aria-label={`${c.text}${by.map((p) => `, fait par ${nameOf(p)}`).join('')}`}>
              <span className="recap__emoji">{c.emoji}</span>
              <span>{c.text}</span>
              <span className="dots">
                {PERSONS.map((p) => (
                  <span key={p} className={cx('dot', !by.includes(p) && 'dot--hollow')} data-person={p} />
                ))}
              </span>
            </div>
          )
        })}
      </div>
      <p className="meta recap__legend">
        {PERSONS.map((p) => (
          <span key={p}>
            <span className="dot" data-person={p} /> {nameOf(p)}
          </span>
        ))}
      </p>
    </>
  )
}

/** Une carte à la fois, plein écran. Aucun accès aux données : tout arrive en paramètres. */
export function RecapView({
  cards,
  period,
  onClose,
  onPrev,
  onNext,
  other,
  onEnd,
  photos,
}: {
  cards: Card[]
  period: string
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  /** La dernière carte est affichée. */
  onEnd?: () => void
  /** Passage du mois à son année, et retour. */
  other?: { label: string; open: () => void }
  photos: (v: Photos) => ReactNode
}) {
  const [at, setAt] = useState(0)
  // Les données peuvent arriver ou changer pendant la lecture.
  const index = Math.min(at, cards.length - 1)
  const card = cards[index]
  const step = (d: number) => setAt(Math.max(0, Math.min(cards.length - 1, index + d)))

  const ended = index === cards.length - 1
  useEffect(() => {
    if (ended) onEnd?.()
  }, [ended])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const tap = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    step(e.clientX - box.left < box.width * 0.35 ? -1 : 1)
  }

  return (
    <div className="recap" role="dialog" aria-modal="true" aria-label={`Récap, ${period}`}>
      <div className="recap__head">
        <button type="button" className="link-btn" onClick={onPrev} disabled={!onPrev} aria-label="Récap précédent">
          ‹
        </button>
        <strong>{period}</strong>
        <button type="button" className="link-btn" onClick={onNext} disabled={!onNext} aria-label="Récap suivant">
          ›
        </button>
        <button type="button" className="link-btn recap__close" onClick={onClose}>
          Fermer
        </button>
      </div>
      <div className="recap__progress" aria-hidden="true">
        {cards.map((c, i) => (
          <span key={c.id} className={cx(i <= index && 'is-seen')} />
        ))}
      </div>
      <section key={card.id} className="card recap__card" data-color={card.color} data-person={card.person} onClick={tap} aria-live="polite">
        <div className="recap__body">
          <Sticker emoji={card.emoji} color={card.color} size={90} rotate={-6} />
          <h1 className="recap__title">{card.title}</h1>
          {card.big && <p className="recap__big">{card.big}</p>}
          {card.text && <p className="recap__text">{card.text}</p>}
          {card.visual && <VisualBlock visual={card.visual} photos={photos} />}
        </div>
      </section>
      <div className="recap__foot">
        <button type="button" className="btn btn--surface" onClick={() => step(-1)} disabled={index === 0}>
          Précédent
        </button>
        <button type="button" className="btn btn--primary" onClick={() => (index === cards.length - 1 ? onClose() : step(1))}>
          {index === cards.length - 1 ? 'Terminer' : 'Suivant'}
        </button>
      </div>
      {other && (
        <button type="button" className="link-btn recap__other" onClick={other.open}>
          {other.label}
        </button>
      )}
    </div>
  )
}
