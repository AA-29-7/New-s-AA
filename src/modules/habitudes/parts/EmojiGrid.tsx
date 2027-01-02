import { useState } from 'react'
import { cx } from '../../../shared/ui'
import { EMOJIS } from '../data/demo'
import { pickEmoji } from '../drink'

/** Choix d'un emoji : la sélection, ou n'importe lequel depuis le clavier du téléphone. */
export function EmojiGrid({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  const [text, setText] = useState('')
  const custom = !EMOJIS.includes(value)
  return (
    <>
      <div className="emojigrid">
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            className={cx('emojigrid__item emoji', e === value && 'is-active')}
            aria-pressed={e === value}
            onClick={() => {
              setText('')
              onChange(e)
            }}
          >
            {e}
          </button>
        ))}
      </div>
      <input
        className={cx('field', custom && 'field--accent')}
        aria-label="Autre emoji"
        placeholder={custom ? `Choisi : ${value} (tape pour changer)` : 'Autre emoji : tape-le avec ton clavier'}
        autoComplete="off"
        value={text}
        onChange={(ev) => {
          const picked = pickEmoji(ev.target.value)
          setText(picked ? '' : ev.target.value)
          if (picked) onChange(picked)
        }}
      />
    </>
  )
}
