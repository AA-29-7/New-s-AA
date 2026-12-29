import { useCallback, useState } from 'react'
import { Chip } from '../../../shared/ui'
import type { Mood } from '../types'
import { AddMoodSheet } from './AddMoodSheet'

export function MoodPicker({
  moods,
  chosen,
  onToggle,
  onAdd,
  onHide,
}: {
  moods: Mood[]
  chosen: string[]
  onToggle: (id: string, on: boolean) => void
  onAdd: (label: string, emoji: string, color: Mood['color']) => boolean
  onHide: (id: string) => void
}) {
  const [adding, setAdding] = useState(false)
  const close = useCallback(() => setAdding(false), [])
  return (
    <section className="card journal__section">
      <h2 className="journal__label">Comment tu te sens ?</h2>
      <div className="chips chips--wrap">
        {moods
          .filter((m) => !m.hidden || chosen.includes(m.id))
          .map((m) => {
            const on = chosen.includes(m.id)
            return (
              <Chip key={m.id} active={on} className="journal__mood" data-color={m.color} onClick={() => onToggle(m.id, !on)}>
                <span className="emoji" aria-hidden="true">
                  {m.emoji}
                </span>{' '}
                {m.label}
              </Chip>
            )
          })}
        <Chip className="chip--dashed" onClick={() => setAdding(true)} aria-label="Ajouter une humeur">
          ＋
        </Chip>
      </div>
      <AddMoodSheet open={adding} onClose={close} moods={moods} onAdd={onAdd} onHide={onHide} />
    </section>
  )
}
