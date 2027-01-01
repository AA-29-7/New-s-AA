import { useToday } from '../../../shared/lib/useToday'
import type { Person } from '../../../shared/people'
import { badges, nextBadge, weekStreak } from '../logic'
import type { Rating } from '../types'

const ordinal = (n: number) => (n === 1 ? '1er' : `${n}e`)
const titles = (n: number) => `${n} ${n > 1 ? 'titres vus' : 'titre vu'}`

/** Mon jeu : tout est recalculé depuis mes coches « vu », rien n'est stocké. */
export function Game({ ratings, me }: { ratings: Rating[]; me: Person }) {
  const today = useToday()
  const count = ratings.filter((r) => r.person === me && r.seen).length
  const weeks = weekStreak(ratings, me, today)
  const next = nextBadge(count)

  return (
    <section className="card bobine__game" aria-labelledby="bobine-game">
      <div className="bobine__game-head">
        <h2 id="bobine-game" className="eyebrow">
          {titles(count)}
        </h2>
        {/* Série en semaines : StreakPill compte en jours, on ne reprend que son style. */}
        {weeks > 0 && (
          <span className="streak">
            🔥 {weeks} {weeks > 1 ? 'semaines' : 'semaine'} d’affilée
          </span>
        )}
      </div>
      {count > 0 && (
        <ul className="bobine__badges" aria-label="Mes badges">
          {badges(count).map((t) => (
            <li key={t} className="tag tag--user">
              🏅 {ordinal(t)} titre vu
            </li>
          ))}
        </ul>
      )}
      <p className="meta">
        {next ? `Prochain badge au ${ordinal(next)} titre vu : encore ${next - count}.` : 'Tous les badges sont à toi.'}
      </p>
    </section>
  )
}
