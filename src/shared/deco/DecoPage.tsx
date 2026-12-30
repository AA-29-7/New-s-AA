import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useToday } from '../lib/useToday'
import { nameOf, usePerson } from '../person'
import { useTheme } from '../theme'
import { Avatar, OwnerDots, Segment, Switch, cx } from '../ui'
import { bgOf, colorOf, offered, personShades } from './logic'
import { ASSORTED, BACKGROUNDS, DEFAULT_COLOR, SURPRISES, type BgGroup } from './palette'
import { useDeco } from './useDeco'
import './deco.css'

const GROUPS: { value: BgGroup; label: string }[] = [
  { value: 'couleurs', label: 'Couleurs' },
  { value: 'saisons', label: 'Saisons' },
  { value: 'fetes', label: 'Fêtes' },
]

const ALL_SWATCHES = [...ASSORTED.alex, ...ASSORTED.antoine, ...SURPRISES.flat()]

/** Réglages de la Déco du QG (maquette 10a, 10b) : ma couleur et mon fond. */
export function DecoPage() {
  const { me, other } = usePerson()
  const { theme } = useTheme()
  const { mine, theirs, save } = useDeco()
  const today = useToday()

  const saved = colorOf(mine, me)
  const otherColor = colorOf(theirs, other)
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? saved

  const [surprise, setSurprise] = useState<number | null>(null)
  const swatches = offered(surprise === null ? ASSORTED[me] : SURPRISES[surprise], otherColor)

  const current = bgOf(mine, today)
  const [tab, setTab] = useState<BgGroup | null>(null)
  const group = tab ?? current.group

  // L'aperçu repose les variables de la personne sur sa seule carte.
  const shades = personShades(shown, theme)
  const preview =
    shown === DEFAULT_COLOR[me]
      ? ({ '--user-base': `var(--${me}-base)` } as CSSProperties)
      : ({
          [`--${me}-base`]: shades.base,
          [`--${me}-tint`]: shades.tint,
          [`--${me}-ink`]: shades.ink,
          '--user-base': shades.base,
          '--user-tint': shades.tint,
          '--user-ink': shades.ink,
        } as CSSProperties)
  const otherName = ALL_SWATCHES.find((s) => s.hex === otherColor)?.name.toLowerCase()

  return (
    <div className="page deco">
      <div className="page__head">
        <Link to="/" className="link-btn link-btn--soft">
          ‹ Retour
        </Link>
        <h1 className="screen-title">Déco du QG</h1>
        <p className="muted">Ton QG, à ta façon. {nameOf(other)} garde ses propres réglages.</p>
      </div>

      <div className="grid-auto">
        <section className="stack" aria-label="Ma couleur">
          <div className="card deco__preview" style={preview}>
            <div className="deco__hello">
              <Avatar person={me} />
              <span>
                Bonjour <span className="deco__name">{nameOf(me)}</span>
              </span>
            </div>
            <div className="deco__owners">
              <span className="deco__owner deco__owner--me">
                <OwnerDots owner={me} /> À moi
              </span>
              <span className="deco__owner">
                <OwnerDots owner={other} /> {nameOf(other)}
              </span>
              <span className="deco__owner">
                <OwnerDots owner="both" /> Commun
              </span>
            </div>
          </div>
          <p className="meta">
            Rappel : {nameOf(other)} {otherName ? `est en ${otherName}` : 'a sa couleur'}. Les teintes trop proches sont écartées.
          </p>
          <div className="eyebrow">{surprise === null ? `Assorties à ${nameOf(other)}` : 'Surprise'}</div>
          <div className="deco__swatches">
            {swatches.map((s) => (
              <button key={s.hex} type="button" className="deco__swatch" aria-pressed={s.hex === shown} onClick={() => setDraft(s.hex)}>
                <span className="deco__disc" style={{ background: s.hex }} aria-hidden="true">
                  {s.hex === shown ? '✓' : ''}
                </span>
                {s.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn--outline btn--block"
            onClick={() => setSurprise((n) => (n === null ? 0 : (n + 1) % SURPRISES.length))}
          >
            🎲 Surprends-moi
          </button>
          {surprise !== null && (
            <button type="button" className="btn btn--text btn--block" onClick={() => setSurprise(null)}>
              Revenir aux assorties
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary btn--block"
            style={preview}
            disabled={shown === saved}
            onClick={() => save({ color: shown })}
          >
            Garder cette couleur
          </button>
        </section>

        <section className="stack" aria-label="Mon fond">
          <div className="eyebrow">Mon fond</div>
          <Segment options={GROUPS} value={group} onChange={setTab} label="Type de fond" />
          <div className="deco__bgs">
            {BACKGROUNDS.filter((b) => b.group === group).map((b) => (
              <button
                key={b.id}
                type="button"
                className={cx('deco__bg', b.id === current.id && 'is-active')}
                aria-pressed={b.id === current.id}
                onClick={() => save({ bg: b.id, auto: false })}
              >
                <span className="deco__tile emoji" style={{ background: `linear-gradient(180deg, ${b.top}, ${b.bottom})` }} aria-hidden="true">
                  {b.emojis.join('')}
                </span>
                {b.id === current.id ? '✓ ' : ''}
                {b.name}
              </button>
            ))}
          </div>
          <div className="spread">
            <span>Changer tout seul selon la saison et les fêtes</span>
            <Switch
              checked={!!mine?.auto}
              label="Changer tout seul selon la saison et les fêtes"
              // En l'éteignant, on garde le fond affiché.
              onChange={(auto) => {
                setTab(null)
                save(auto ? { auto } : { auto, bg: current.id })
              }}
            />
          </div>
          {theme === 'dark' && <p className="meta">En mode sombre, le fond reste sombre.</p>}
        </section>
      </div>
    </div>
  )
}
