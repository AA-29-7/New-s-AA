import { parseIso, addDays, isoDate } from '../../../shared/lib/dates'
import { weekStart } from '../logic'

const short = (iso: string) => parseIso(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

export function WeekNav({ week, onChange }: { week: string; onChange: (w: string) => void }) {
  const move = (n: number) => onChange(isoDate(addDays(parseIso(week), n * 7)))
  const label = week === weekStart(new Date()) ? 'Cette semaine' : `Semaine du ${short(week)}`
  return (
    <div className="menu__weeknav">
      <button type="button" className="btn btn--surface" onClick={() => move(-1)} aria-label="Semaine précédente">
        ‹
      </button>
      <strong>{label}</strong>
      <button type="button" className="btn btn--surface" onClick={() => move(1)} aria-label="Semaine suivante">
        ›
      </button>
    </div>
  )
}
