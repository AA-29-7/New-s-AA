import { cx } from '../../../shared/ui'
import type { Habit } from '../types'

/** Pastille de série : en jours, ou en semaines pour une habitude hebdomadaire. */
export function Streak({ habit, n, accent }: { habit: Habit; n: number; accent?: boolean }) {
  return (
    <span className={cx('streak', accent && 'streak--accent')}>
      🔥 {n} {habit.type === 'weekly' ? 'sem' : 'j'}
    </span>
  )
}
