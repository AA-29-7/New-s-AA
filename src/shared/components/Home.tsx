import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { AppModule } from '../../app/modules'
import { DecoCorner } from '../deco/DecoCorner'
import { CRYPTO, QUOTES } from '../home/content'
import { FunFactCard } from '../home/FunFact'
import '../home/home.css'
import { useHomeLayout } from '../home/useHomeLayout'
import { dayIndex, longDate } from '../lib/dates'
import { nameOf, usePerson } from '../person'
import { QuestCard } from '../quest/QuestCard'
import { Avatar, Lock, Sticker, cx, useOnline } from '../ui'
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

type Block = { id: string; label: string; node: ReactNode; resizable?: boolean }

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

export function Home({ modules, extra }: { modules: AppModule[]; extra?: ReactNode }) {
  const { me } = usePerson()
  const { openProfile } = useShell()
  const online = useOnline()
  const blocks: Block[] = [
    { id: 'recap', label: 'Récaps', node: extra },
    { id: 'quest', label: 'Quête du mois', node: <QuestCard /> },
    ...modules.flatMap((m) => (m.TodayCard ? [{ id: m.id, label: m.label, node: <m.TodayCard /> }] : [])),
    ...modules.filter((m) => !m.TodayCard).map((m) => ({ id: m.id, label: m.label, node: <ModuleTile module={m} />, resizable: true })),
    { id: 'fact', label: 'Fun fact', node: <FunFactCard /> },
  ]
  const byId = new Map(blocks.map((b) => [b.id, b]))
  const { layout } = useHomeLayout(blocks.map((b) => b.id))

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
      </div>
      {!online && (
        <p className="banner" role="status">
          Tes coches sont gardées sur le téléphone. Elles partiront au retour du réseau.
        </p>
      )}
      <div className="hgrid">
        {layout.order
          .filter((id) => !layout.hidden.includes(id))
          .map((id) => {
            const block = byId.get(id)!
            const size = block.resizable ? (layout.band.includes(id) ? 'bande' : 'petit') : undefined
            return (
              <div key={id} className={cx('hblock', size && `hblock--${size}`)} data-id={id}>
                <div className="hblock__body">{block.node}</div>
              </div>
            )
          })}
      </div>
    </div>
  )
}
