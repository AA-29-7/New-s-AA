import { isoDate } from '../../../shared/lib/dates'
import { PERSONS, nameOf, usePerson, type Person } from '../../../shared/person'
import { Avatar, OwnerDots, ProgressBar, Sticker, cx } from '../../../shared/ui'
import { LEVEL_POINTS, doneNow, duelScore, streakOf, teamLevel, teamScore } from '../logic'
import { useHabits } from '../store'
import { BingoCard } from './BingoCard'
import { Streak } from './Streak'
import type { Habit } from '../types'

/** En tête de l'onglet Scores : équipe et niveau, duel de la semaine, séries, habitudes communes. */
export function ScoreCards({ onStreaks }: { onStreaks: (k: 'cur' | 'rec') => void }) {
  const { me, other } = usePerson()
  const store = useHabits()
  const today = store.today
  const iso = isoDate(today)
  const score = teamScore(store.allHabits, store.history, today)
  const inLevel = score % LEVEL_POINTS

  const duel = (p: Person) => duelScore(store.allHabits, store.history, p, today)
  const rate = (p: Person) => {
    const d = duel(p)
    return d.total ? d.done / d.total : null
  }
  const [mine, theirs] = [rate(me), rate(other)]
  const percent = (r: number | null) => (r == null ? '—' : `${Math.round(r * 100)} %`)
  const leader = mine == null || theirs == null || mine === theirs ? null : mine > theirs ? me : other

  // Classées par durée : une semaine vaut sept jours.
  const days = ({ h, n }: { h: Habit; n: number }) => (h.type === 'weekly' ? n * 7 : n)
  const series = store.habits
    .filter((h) => h.type !== 'goal')
    .map((h) => ({ h, n: streakOf(h, store.history[h.id] ?? {}, today).current }))
    .sort((a, b) => days(b) - days(a))
    .slice(0, 5)
  const common = store.habits.filter((h) => h.owner === 'both')

  return (
    <div className="grid-auto hgrid">
      <section className="card csec" aria-label="Score d'équipe">
        <span className="hgroup__title">
          <OwnerDots owner="both" />
          Score d'équipe
        </span>
        <div className="spread">
          <span className="hstats__num">{score} points</span>
          <strong>Niveau {teamLevel(score)}</strong>
        </div>
        <ProgressBar value={inLevel / LEVEL_POINTS} ink large />
        <p className="meta">Encore {LEVEL_POINTS - inLevel} points pour le niveau {teamLevel(score) + 1}. Seules les habitudes communes comptent.</p>
      </section>

      <section className="card csec" aria-label="Duel">
        <strong>Duel de la semaine</strong>
        <div className="hduel">
          <div className="hduel__side">
            <Avatar person={me} size={44} />
            <strong>{nameOf(me)}</strong>
          </div>
          <div className="hduel__rates">
            <span className="person-text" data-person={me}>
              {leader === me && '👑 '}
              {percent(mine)}
            </span>
            <span className="hduel__sep">–</span>
            <span className="person-text" data-person={other}>
              {percent(theirs)}
              {leader === other && ' 👑'}
            </span>
          </div>
          <div className="hduel__side">
            <Avatar person={other} size={44} />
            <strong>{nameOf(other)}</strong>
          </div>
        </div>
        <p className="meta">Réussite sur les habitudes perso, périodes terminées ou déjà réussies.</p>
      </section>

      <BingoCard />

      <section className="card csec" aria-label="Séries">
        <div className="spread">
          <strong>Séries en cours</strong>
          <button type="button" className="link-btn" onClick={() => onStreaks('rec')}>
            Records ›
          </button>
        </div>
        {series.map(({ h, n }, i) => (
          <div key={h.id} className={cx('row', i === 0 && 'row--first')}>
            <Sticker emoji={h.emoji} color={store.colorOf(h)} size={34} />
            <span className="row__body">
              <span className="row__title hblock">{h.nom}</span>
              <span className="meta">{h.owner === 'both' ? 'Commune' : nameOf(h.owner)}</span>
            </span>
            <Streak habit={h} n={n} />
          </div>
        ))}
        {series.length === 0 && <p className="meta">Crée une habitude pour démarrer une série.</p>}
      </section>

      <section className="card csec" aria-label="Habitudes communes">
        <strong>Habitudes communes</strong>
        {common.map((h, i) => {
          const checks = store.history[h.id] ?? {}
          const done = PERSONS.map((p) => doneNow(h, checks, iso, p))
          return (
            <div key={h.id} className={cx('row', i === 0 && 'row--first')}>
              <Sticker emoji={h.emoji} color={store.colorOf(h)} size={34} />
              <span className="row__body">
                <span className="row__title hblock">{h.nom}</span>
                <span className="meta">{done.every(Boolean) ? 'Faite à deux' : done.some(Boolean) ? 'Une personne sur deux' : 'Pas encore faite'}</span>
              </span>
              <span className="hpair">
                {PERSONS.map((p, k) => (
                  <span key={p} className={cx('check hpair__c', done[k] && 'is-on')} data-person={p} aria-label={`${nameOf(p)} : ${done[k] ? 'fait' : 'pas encore'}`}>
                    {done[k] ? '✓' : ''}
                  </span>
                ))}
              </span>
            </div>
          )
        })}
        {common.length === 0 && <p className="meta">Aucune habitude commune pour l'instant.</p>}
      </section>
    </div>
  )
}
