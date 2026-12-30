import { useState } from 'react'
import { longDate, parseIso } from '../../../shared/lib/dates'
import { DraftTextarea } from '../../../shared/ui'
import { questionFor } from '../logic'
import { MoodPicker } from '../parts/MoodPicker'
import { ProudStars } from '../parts/ProudStars'
import { Shell } from '../parts/Shell'
import { Streak } from '../parts/Streak'
import { useJournal } from '../store'

export function DayScreen({ date, back = { to: '/', label: 'Le QG' } }: { date: string; back?: { to: string; label: string } }) {
  const journal = useJournal()
  const [offset, setOffset] = useState(0)
  const page = journal.page(date)

  return (
    <Shell back={back} title={longDate(parseIso(date))} aside={<Streak pages={journal.pages} />}>
      {journal.error ? (
        <p className="card" role="alert">
          Ton Journal ne se charge pas. Réessaie.
        </p>
      ) : journal.loading ? (
        // Aucun champ tant que la page n'est pas lue : taper dans un champ vide écraserait le texte enregistré.
        <p className="meta">Ouverture…</p>
      ) : (
        <>
          <MoodPicker
            moods={journal.moods}
            chosen={page.moods}
            onToggle={(id, on) => journal.toggleMood(date, id, on)}
            onAdd={journal.addMood}
            onHide={journal.hideMood}
          />
          {journal.locked && (
            <p className="meta" role="status">
              Vérification de ta page… les textes s’ouvrent dans un instant.
            </p>
          )}
          <div className="card journal__section">
            <label className="journal__section">
              <span className="journal__label">Ta fierté du jour</span>
              <DraftTextarea className="field" readOnly={journal.locked} rows={2} value={page.proud} onCommit={(v) => journal.setText(date, 'proud', v)} />
            </label>
            <ProudStars value={page.stars} onChange={(n) => journal.setStars(date, n)} />
          </div>
          <div className="card journal__section">
            <label className="journal__section">
              <span className="journal__label">Ta journée</span>
              <DraftTextarea className="field" readOnly={journal.locked} rows={6} value={page.story} onCommit={(v) => journal.setText(date, 'story', v)} />
            </label>
            <p>
              <span aria-hidden="true">💡 </span>
              {questionFor(date, offset)}
            </p>
            <button type="button" className="btn btn--text journal__other" onClick={() => setOffset((o) => o + 1)}>
              Une autre question
            </button>
          </div>
        </>
      )}
    </Shell>
  )
}
