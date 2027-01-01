import { useState } from 'react'
import { Link } from 'react-router-dom'
import { isoDate, monthYear, parseIso } from '../../../shared/lib/dates'
import { useToday } from '../../../shared/lib/useToday'
import { isWritten, monthGrid } from '../logic'
import { Shell } from '../parts/Shell'
import { Streak } from '../parts/Streak'
import { useJournal } from '../store'

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export function CalendarScreen() {
  const journal = useJournal()
  const today = useToday()
  const todayIso = isoDate(today)
  const [shift, setShift] = useState(0)
  const month = new Date(today.getFullYear(), today.getMonth() + shift, 1)

  return (
    <Shell back={{ to: '/', label: 'Le QG' }} title="Calendrier" aside={<Streak pages={journal.pages} />}>
      {journal.error ? (
        <p className="card" role="alert">
          Ton Journal ne se charge pas. Réessaie.
        </p>
      ) : (
        <section className="card journal__section">
          <div className="journal__bar">
            <button type="button" className="btn btn--text" onClick={() => setShift((s) => s - 1)} aria-label="Mois précédent">
              ‹
            </button>
            <h2 className="journal__label">{monthYear(month)}</h2>
            <button type="button" className="btn btn--text" disabled={shift >= 0} onClick={() => setShift((s) => s + 1)} aria-label="Mois suivant">
              ›
            </button>
          </div>
          <div className="journal__grid">
            {WEEKDAYS.map((d, i) => (
              <span key={i} className="meta journal__weekday" aria-hidden="true">
                {d}
              </span>
            ))}
            {monthGrid(month).map((iso, i) => {
              if (!iso) return <span key={`vide-${i}`} />
              const date = parseIso(iso)
              const name = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
              if (iso > todayIso)
                return (
                  <span key={iso} className="journal__day journal__day--future">
                    {date.getDate()}
                  </span>
                )
              const page = journal.pages[iso]
              const mood = journal.moods.find((m) => m.id === page?.moods[0])
              const written = isWritten(page)
              return (
                <Link
                  key={iso}
                  to={iso === todayIso ? '/journal' : `/journal/jour/${iso}`}
                  className={iso === todayIso ? 'journal__day journal__day--today' : 'journal__day'}
                  data-color={mood?.color}
                  aria-label={`${name}, ${mood?.label ?? (written ? 'écrit' : 'rien')}`}
                >
                  <span>{date.getDate()}</span>
                  <span className="emoji" aria-hidden="true">
                    {mood?.emoji ?? (written ? '•' : ' ')}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </Shell>
  )
}
