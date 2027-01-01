import { useState } from 'react'
import { addDays, daysInMonth, isoDate, monthYear } from '../../../shared/lib/dates'
import { nameOf, usePerson, type Person } from '../../../shared/person'
import { Chip, Ring, Segment, Sticker, cssVars, cx } from '../../../shared/ui'
import {
  doneOn,
  habitRate,
  habitsOf,
  level,
  monthStartOf,
  perfectDays,
  perfectRun,
  periods,
  ratioOn,
  regularity,
  streaks,
} from '../logic'
import { Streak } from '../parts/Streak'
import { ScoreCards } from '../parts/ScoreCards'
import { useHabits } from '../store'
import type { StreakList } from '../parts/Sheets'

type Period = 'semaine' | 'mois' | 'annee'
type Scope = 'me' | 'other'
const DAY_HEAD = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const pct = (x: number) => `${Math.round(x * 100)} %`
/** Niveau d'une barre : plein à 100 %, éclairci en dessous (charte §8). */
const barLevel = (x: number) => (x >= 0.995 ? 3 : x >= 0.8 ? 2 : 1)

/** Trois compteurs ; ceux qui ouvrent une liste portent un « › ». */
function Counters({ items }: { items: { value: string; label: string; onClick?: () => void }[] }) {
  return (
    <div className="hstats">
      {items.map((it) =>
        it.onClick ? (
          <button key={it.label} type="button" className="card hstat card--click" onClick={it.onClick}>
            <span className="hstats__num">{it.value}</span>
            <span className="meta">{it.label} ›</span>
          </button>
        ) : (
          <div key={it.label} className="card hstat">
            <span className="hstats__num">{it.value}</span>
            <span className="meta">{it.label}</span>
          </div>
        ),
      )}
    </div>
  )
}

/** Onglet Scores : équipe, duel et séries, puis calendrier et récaps des habitudes quotidiennes. */
export function ScoresTab({ onStreaks }: { onStreaks: (list: StreakList) => void }) {
  const { me, other } = usePerson()
  const store = useHabits()
  const [period, setPeriod] = useState<Period>('mois')
  const [scope, setScope] = useState<Scope>('me')
  const p: Person = scope === 'other' ? other : me
  const today = store.today
  // Les archivées restent dans le calendrier et les récaps des jours passés.
  const H = store.allHabits
  const hist = store.history
  const mine = habitsOf(store.habits, p).filter((h) => h.type !== 'goal')
  // Les maximums mêlent jours et semaines : on ne garde que les habitudes quotidiennes.
  const dailies = mine.filter((h) => h.type !== 'weekly')
  const streak = (h: (typeof H)[number]) => streaks(periods(h, hist[h.id] ?? {}, today))
  const curMax = Math.max(0, ...dailies.map((h) => streak(h).current))
  const recMax = Math.max(0, ...dailies.map((h) => streak(h).best))

  const month = () => {
    const start = monthStartOf(today)
    const n = daysInMonth(today.getFullYear(), today.getMonth())
    const lead = (start.getDay() + 6) % 7
    const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: n }, (_, i) => addDays(start, i))]
    const top = mine
      .map((h) => ({ h, n: streak(h).current }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
    return (
      <>
        <Counters
          items={[
            { value: `🔥 ${curMax} j`, label: 'série en cours', onClick: () => onStreaks({ kind: 'cur', person: p }) },
            { value: `${recMax} j`, label: 'plus longue série', onClick: () => onStreaks({ kind: 'rec', person: p }) },
            { value: pct(regularity(H, hist, p, start, today)), label: 'ce mois-ci' },
          ]}
        />
        <div className="grid-auto hgrid">
          <section className="card csec">
            <strong>Streaks en cours</strong>
            {top.map(({ h, n }, i) => (
              <div key={h.id} className={cx('row', i === 0 && 'row--first')}>
                <Sticker emoji={h.emoji} color={store.colorOf(h)} size={34} />
                <span className="row__body row__title">{h.nom}</span>
                <Streak habit={h} n={n} />
              </div>
            ))}
          </section>
          <section className="card csec">
            <div className="spread">
              <strong className="hcal__title">{monthYear(today)}</strong>
              {scope === 'other' && <span className="meta">{nameOf(other)}</span>}
            </div>
            <div className="hcal" data-person={p}>
              {DAY_HEAD.map((d) => (
                <span key={d} className="hcal__head">
                  {d}
                </span>
              ))}
              {cells.map((d, i) =>
                d ? (
                  <span
                    key={i}
                    className={cx('hcal__day', isoDate(d) === isoDate(today) && 'is-today')}
                    data-level={d > today ? 'future' : level(ratioOn(H, hist, p, d))}
                    title={d > today ? undefined : pct(ratioOn(H, hist, p, d) ?? 0)}
                  >
                    {d.getDate()}
                  </span>
                ) : (
                  <span key={i} />
                ),
              )}
            </div>
            <div className="hlegend" data-person={p}>
              {(['0', '1', '2', '3'] as const).map((l, i) => (
                <span key={l}>
                  <span className="hcal__day hlegend__dot" data-level={l} />
                  {['Rien', 'Un peu', 'Presque', 'Tout fait'][i]}
                </span>
              ))}
              <span>
                <span className="hcal__day hlegend__dot" data-level="future" />À venir
              </span>
            </div>
          </section>
        </div>
      </>
    )
  }

  const recap = (kind: 'semaine' | 'annee') => {
    const weekStart = addDays(today, -((today.getDay() + 6) % 7))
    const from = kind === 'semaine' ? weekStart : new Date(today.getFullYear(), 0, 1)
    const reg = regularity(H, hist, p, from, today)
    const bars =
      kind === 'semaine'
        ? Array.from({ length: 7 }, (_, i) => {
            const d = addDays(weekStart, i)
            return { label: DAY_HEAD[i][0], value: d > today ? null : (ratioOn(H, hist, p, d) ?? 0) }
          })
        : MONTH_LETTERS.map((label, m) => {
            if (m > today.getMonth()) return { label, value: null }
            const s = new Date(today.getFullYear(), m, 1)
            const e = m === today.getMonth() ? today : new Date(today.getFullYear(), m + 1, 0)
            return { label, value: regularity(H, hist, p, s, e) }
          })
    const tops = mine
      .flatMap((h) => {
        const r = habitRate(h, hist, p, from, today)
        return r == null ? [] : [{ h, r }]
      })
      .sort((a, b) => b.r - a.r)
      .slice(0, 3)
    // Toutes les coches de la période, habitudes hebdomadaires et archivées comprises.
    const checks = habitsOf(H, p)
      .filter((h) => h.type !== 'goal')
      .reduce((n, h) => n + Object.keys(hist[h.id] ?? {}).filter((iso) => iso >= isoDate(from) && doneOn(h, hist[h.id], iso, p)).length, 0)
    const title =
      kind === 'semaine'
        ? `Du ${weekStart.getDate()} au ${addDays(weekStart, 6).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
        : `Année ${today.getFullYear()}`
    const perfect = perfectDays(H, hist, p, from, today)
    return (
      <>
        <section className="card hrecap">
          <Ring value={reg} size={92} person={p}>
            <span className="hrecap__pct">{pct(reg)}</span>
          </Ring>
          <div>
            <div className="eyebrow">
              {scope === 'other' ? `${nameOf(other)} · ` : ''}
              {title}
            </div>
            <p>
              {checks.toLocaleString('fr-FR')} coche{checks > 1 ? 's' : ''} {kind === 'semaine' ? 'cette semaine' : 'depuis janvier'}.{' '}
              {perfect > 0 ? `${perfect} jour${perfect > 1 ? 's' : ''} où tout était fait.` : 'Pas encore de journée parfaite.'}
            </p>
          </div>
        </section>
        <Counters
          items={[
            kind === 'semaine'
              ? { value: `${perfectRun(H, hist, p, from, today)} j`, label: 'tout fait d’affilée' }
              : { value: String(perfect), label: 'jours parfaits' },
            { value: `🔥 ${recMax} j`, label: 'plus longue série', onClick: () => onStreaks({ kind: 'rec', person: p }) },
            { value: `🔥 ${curMax} j`, label: 'série en cours', onClick: () => onStreaks({ kind: 'cur', person: p }) },
          ]}
        />
        <div className="grid-auto hgrid">
          <section className="card csec">
            <div className="spread">
              <strong>{kind === 'semaine' ? 'Jour par jour' : 'Mois par mois'}</strong>
              <span className="meta">% d'habitudes faites</span>
            </div>
            <div className="hbars" data-person={p}>
              {bars.map((b, i) => (
                <div key={i} className="hbars__col">
                  <span
                    className="hbars__bar"
                    data-level={b.value == null ? 'future' : barLevel(b.value)}
                    style={cssVars({ '--h': b.value == null ? 0.12 : Math.max(0.04, b.value) })}
                    title={b.value == null ? undefined : pct(b.value)}
                  />
                  <span className="meta">{b.label}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="card csec">
            <strong>Les plus solides</strong>
            {tops.map(({ h, r }) => (
              <div key={h.id} className="htop">
                <Sticker emoji={h.emoji} color={store.colorOf(h)} size={30} />
                <span className="row__body">
                  <span className="row__title hblock">{h.nom}</span>
                  <span className="htop__bar" data-person={p}>
                    <span style={cssVars({ '--w': r })} />
                  </span>
                </span>
                <strong>{pct(r)}</strong>
              </div>
            ))}
          </section>
        </div>
      </>
    )
  }

  return (
    <div className="stack">
      <ScoreCards onStreaks={(kind) => onStreaks({ kind })} />
      <Segment<Period>
        options={[
          { value: 'semaine', label: 'Semaine' },
          { value: 'mois', label: 'Mois' },
          { value: 'annee', label: 'Année' },
        ]}
        value={period}
        onChange={setPeriod}
        className="hseg-goals"
        label="Période"
      />
      <div className="chips noscroll">
        <Chip active={scope === 'me'} onClick={() => setScope('me')}>
          Moi
        </Chip>
        <Chip active={scope === 'other'} onClick={() => setScope('other')}>
          {nameOf(other)}
        </Chip>
      </div>
      {period === 'mois' ? month() : recap(period)}
    </div>
  )
}
