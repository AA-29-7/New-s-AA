import { useId } from 'react'
import { useDraft } from '../../../shared/lib/useDraft'
import { saisi } from '../logic'

const lire = (texte: string, plafond: number) => {
  const v = texte.replace(/\s/g, '').replace(',', '.')
  const n = Number(v)
  return v === '' || !Number.isFinite(n) ? null : Math.min(plafond, Math.max(0, n))
}

interface Props {
  label: string
  unit: '€' | '%'
  value: number | null | undefined
  /** Bornes du curseur seulement : la saisie au clavier peut dépasser. */
  max: number
  step: number
  onCommit: (v: number | null) => void
  /** La valeur affichée vient du relevé automatique. */
  duReleve?: boolean
  /** Présent quand une saisie à la main remplace une valeur du relevé. */
  onRevenir?: () => void
}

/** Un montant : saisie au clavier et curseur. Vide tant qu'il n'est pas saisi. */
export function Amount({ label, unit, value, max, step, onCommit, duReleve, onRevenir }: Props) {
  const id = useId()
  const plafond = unit === '%' ? 100 : Number.MAX_SAFE_INTEGER
  const d = useDraft(saisi(value) ? String(value).replace('.', ',') : '', (t) => onCommit(lire(t, plafond)))
  const n = lire(d.value, plafond)
  return (
    <div className="fin__field">
      <div className="spread">
        <label htmlFor={id} className="row__title">
          {label} ({unit})
        </label>
        {n === null ? <span className="tag">à compléter</span> : duReleve && <span className="tag">du relevé</span>}
      </div>
      <input
        id={id}
        className="field"
        inputMode="decimal"
        autoComplete="off"
        value={d.value}
        onChange={(e) => d.onChange(e.target.value.replace(/[^\d\s.,]/g, ''))}
        onBlur={d.onBlur}
      />
      <input
        type="range"
        className="fin__range"
        aria-label={`${label}, curseur`}
        min={0}
        max={Math.max(max, n ?? 0)}
        step={step}
        value={n ?? 0}
        onChange={(e) => d.onChange(e.target.value)}
      />
      {onRevenir && (
        <button type="button" className="btn btn--text fin__start" onClick={onRevenir}>
          Revenir au relevé
        </button>
      )}
    </div>
  )
}
