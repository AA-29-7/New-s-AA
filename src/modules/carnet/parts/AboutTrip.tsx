import { DraftInput } from '../../../shared/ui'
import { useCarnet } from '../store'
import type { About, PrepTrip } from '../types'

const FIELDS: { key: keyof About; label: string; hint: string }[] = [
  { key: 'reason', label: 'Pourquoi ce voyage', hint: 'anniversaire, souffler…' },
  { key: 'pace', label: 'Rythme', hint: 'tranquille, intense…' },
  { key: 'tastes', label: 'Ce qu’on aime', hint: 'musées, marche, cuisine…' },
  { key: 'avoid', label: 'À éviter', hint: 'foule, réveils tôt…' },
]

/** Repris dans chaque demande à Claude. */
export function AboutTrip({ prep }: { prep: PrepTrip }) {
  const carnet = useCarnet()
  const about: About = prep.about ?? { reason: '', pace: '', tastes: '', avoid: '' }
  return (
    <details className="card csection">
      <summary className="eyebrow">À propos de ce voyage (pour Claude)</summary>
      {FIELDS.map((f) => (
        <label key={f.key} className="stack stack--sm">
          <span className="meta">{f.label}</span>
          <DraftInput
            className="field"
            placeholder={f.hint}
            value={about[f.key]}
            onCommit={(v) => carnet.setPrep(prep.id, (p) => ({ ...p, about: { ...about, ...p.about, [f.key]: v } }))}
          />
        </label>
      ))}
    </details>
  )
}
