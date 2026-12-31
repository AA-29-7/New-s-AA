import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { AppModule } from '../../app/modules'
import { DecoCorner } from '../deco/DecoCorner'
import { CRYPTO, QUOTES } from '../home/content'
import { FunFactCard } from '../home/FunFact'
import { HomeBlock } from '../home/HomeBlock'
import '../home/home.css'
import { MeteoLine } from '../meteo/MeteoLine'
import { toggle } from '../home/layout'
import { useDragOrder } from '../home/useDragOrder'
import { useHomeLayout } from '../home/useHomeLayout'
import { dayIndex, longDate } from '../lib/dates'
import { nameOf, usePerson } from '../person'
import { QuestCard } from '../quest/QuestCard'
import { Avatar, Lock, Sheet, Sticker, cx, useOnline } from '../ui'
import { useShell } from './AppShell'

/** Ligne d'info sous la salutation : citation du jour (Alex) ou cours crypto (Antoine). */
function InfoLine() {
  const { me } = usePerson()
  if (me === 'alex') {
    const [text, author] = QUOTES[dayIndex() % QUOTES.length]
    return (
      <p className="home__info">
        « {text} » {author}
      </p>
    )
  }
  return (
    <p className="home__info">
      {CRYPTO.quotes.map((q) => (
        <span key={q.symbol} className="home__quote">
          {q.symbol} {q.price}{' '}
          <span className={q.up ? 'gain' : 'loss'}>
            {q.up ? '▲' : '▼'} {q.change}
          </span>
          <span aria-hidden="true"> · </span>
        </span>
      ))}
      <span className="home__quote">mis à jour {CRYPTO.updatedAt}</span>
    </p>
  )
}

type Block = { id: string; label: string; node: ReactNode; resizable?: boolean; wide?: boolean; pinned?: boolean }

function ModuleTile({ module: m }: { module: AppModule }) {
  const useSummary = m.useSummary ?? (() => m.summary)
  const summary = useSummary()
  return (
    <Link to={`/${m.id}`} className="card card--md card--click tile">
      <span className="tile__top">
        <Sticker emoji={m.emoji} color={m.color} size={40} rotate={m.rotate} />
        {m.private && <Lock />}
      </span>
      <span>
        <span className="tile__label">
          {m.label}
          {m.private ? ' · privé' : ''}
        </span>
        <span className="tile__title">{summary.title}</span>
        {summary.note && <span className="meta tile__note">{summary.note}</span>}
      </span>
    </Link>
  )
}

export function Home({ modules, extra, todo }: { modules: AppModule[]; extra?: ReactNode; todo?: ReactNode }) {
  const { me } = usePerson()
  const { openProfile } = useShell()
  const online = useOnline()
  const blocks: Block[] = [
    { id: 'todo', label: 'À faire', node: todo },
    { id: 'recap', label: 'Récaps', node: extra },
    // La quête se déplace mais ne se retire pas (charte §10) ; rectangle d'origine, carré au choix.
    { id: 'quest', label: 'Quête du mois', node: <QuestCard />, resizable: true, wide: true, pinned: true },
    ...modules.flatMap((m) => (m.TodayCard ? [{ id: m.id, label: m.label, node: <m.TodayCard /> }] : [])),
    ...modules.filter((m) => !m.TodayCard).map((m) => ({ id: m.id, label: m.label, node: <ModuleTile module={m} />, resizable: true })),
    { id: 'fact', label: 'Fun fact', node: <FunFactCard /> },
  ]
  const byId = new Map(blocks.map((b) => [b.id, b]))
  const { layout, save, loading, ready } = useHomeLayout(blocks.map((b) => b.id))
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const drag = useDragOrder(layout.order, (order) => save({ ...layout, order }), layout.hidden)
  const removed = layout.hidden.map((id) => byId.get(id)!)

  return (
    <div className="page home">
      <header className="page__head home__head">
        <div>
          <div className="eyebrow">{longDate()}</div>
          <h1 className="home__hello">
            Bonjour <span className="home__name">{nameOf(me)}</span>
          </h1>
        </div>
        <DecoCorner />
        <button type="button" className="home__profile" onClick={openProfile} aria-label="Ouvrir mon profil">
          <Avatar person={me} />
        </button>
      </header>
      <div className="page__head">
        <InfoLine />
        <MeteoLine />
      </div>
      {!online && (
        <p className="banner" role="status">
          Tes coches sont gardées sur le téléphone. Elles partiront au retour du réseau.
        </p>
      )}
      <div className={cx('hedit', editing && 'hedit--open')}>
        {editing ? (
          <>
            <button type="button" className="btn btn--surface btn--compact" onClick={() => setAdding(true)}>
              + Ajouter
            </button>
            <button type="button" className="btn btn--primary btn--compact" onClick={() => setEditing(false)}>
              Terminé
            </button>
            <p className="meta">Glisse ⠿ pour déplacer.</p>
          </>
        ) : (
          <button type="button" className="btn btn--text" disabled={loading} onClick={() => setEditing(true)}>
            ✎ Modifier
          </button>
        )}
      </div>
      <div className="hgrid">
        {(ready ? drag.order : [])
          .filter((id) => !layout.hidden.includes(id))
          .map((id) => {
            const block = byId.get(id)!
            return (
              <HomeBlock
                key={id}
                id={id}
                label={block.label}
                // `band` : les blocs passés à l'autre taille que celle d'origine.
                size={block.resizable ? (layout.band.includes(id) !== !!block.wide ? 'bande' : 'petit') : undefined}
                editing={editing}
                dragging={drag.dragging === id}
                onRemove={block.pinned ? undefined : () => save({ ...layout, hidden: toggle(layout.hidden, id) })}
                onSize={() => save({ ...layout, band: toggle(layout.band, id) })}
                handle={drag.handleProps(id)}
              >
                {block.node}
              </HomeBlock>
            )
          })}
      </div>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Ajouter au QG">
        {removed.length === 0 ? (
          <p className="muted">Tous les blocs sont déjà là.</p>
        ) : (
          <div className="hadd">
            {removed.map((b) => (
              <button
                key={b.id}
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  save({ ...layout, hidden: toggle(layout.hidden, b.id) })
                  setAdding(false)
                }}
              >
                + {b.label}
              </button>
            ))}
          </div>
        )}
      </Sheet>
    </div>
  )
}
