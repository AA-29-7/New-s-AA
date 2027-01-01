import { useState, type FormEvent } from 'react'
import { cx, Sheet, STICKER_PALETTE, type StickerColor } from '../../../shared/ui'
import { BASE_MOODS } from '../logic'
import type { Mood } from '../types'

const COLOR_NAMES: Record<StickerColor, string> = {
  surface: 'crème',
  neutral: 'sable',
  sage: 'sauge',
  honey: 'miel',
  coral: 'corail',
  lavender: 'lavande',
  mist: 'brume',
  peach: 'pêche',
  mint: 'menthe',
  rose: 'rose',
}

export function AddMoodSheet({
  open,
  onClose,
  moods,
  onAdd,
  onHide,
}: {
  open: boolean
  onClose: () => void
  moods: Mood[]
  onAdd: (label: string, emoji: string, color: StickerColor) => boolean
  onHide: (id: string) => void
}) {
  const [emoji, setEmoji] = useState('')
  const [label, setLabel] = useState('')
  const [color, setColor] = useState<StickerColor>('sage')
  const [refused, setRefused] = useState(false)
  const mine = moods.filter((m) => !m.hidden && !BASE_MOODS.some((b) => b.id === m.id))

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!onAdd(label, emoji, color)) return setRefused(true)
    setEmoji('')
    setLabel('')
    setRefused(false)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Ajouter une humeur">
      <form className="journal__form" onSubmit={submit}>
        <div className="journal__pair">
          <input className="field journal__emoji" aria-label="Émoji" placeholder="🌿" maxLength={8} value={emoji} onChange={(e) => setEmoji(e.target.value)} />
          <input className="field" aria-label="Mot" placeholder="apaisé" maxLength={24} value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="journal__swatches" role="group" aria-label="Couleur">
          {STICKER_PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              className={cx('swatch-bg', 'journal__swatch')}
              data-color={c}
              aria-label={COLOR_NAMES[c]}
              aria-pressed={c === color}
              onClick={() => setColor(c)}
            >
              {c === color ? '✓' : ''}
            </button>
          ))}
        </div>
        {refused && (
          <p className="meta" role="alert">
            Il faut un émoji et un mot pas encore utilisé.
          </p>
        )}
        <button type="submit" className="btn btn--primary btn--block">
          Ajouter
        </button>
      </form>
      {mine.length > 0 && (
        <ul className="journal__mine">
          {mine.map((m) => (
            <li key={m.id}>
              <span>
                <span className="emoji" aria-hidden="true">
                  {m.emoji}
                </span>{' '}
                {m.label}
              </span>
              <button type="button" className="btn btn--text" onClick={() => onHide(m.id)}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
