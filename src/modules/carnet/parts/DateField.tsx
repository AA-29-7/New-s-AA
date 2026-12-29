import { parseIso } from '../../../shared/lib/dates'
import { cx } from '../../../shared/ui'

function openPicker(input: HTMLInputElement) {
  try {
    input.showPicker()
  } catch {
    // Navigateur ancien : le champ natif garde son comportement.
  }
}

/**
 * Champ de date toujours affiché en français. Le champ natif suit la langue du téléphone
 * (mm/dd/yyyy) : il reste là, invisible, pour ouvrir le calendrier.
 */
export function DateField({ value, min, onChange }: { value: string; min?: string; onChange(value: string): void }) {
  return (
    <span className="datefield">
      <span className={cx('field datefield__text', !value && 'muted')} aria-hidden="true">
        {value ? parseIso(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'jj/mm/aaaa'}
      </span>
      <input
        className="datefield__input"
        type="date"
        lang="fr"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        // La saisie au clavier serait aveugle : toute touche ouvre le calendrier, Suppr vide le champ.
        onKeyDown={(e) => {
          if (e.key === 'Tab' || e.key === 'Escape') return
          e.preventDefault()
          if (e.key === 'Backspace' || e.key === 'Delete') onChange('')
          else openPicker(e.currentTarget)
        }}
        // Sur ordinateur, un clic sur un champ invisible n'ouvre pas le calendrier tout seul.
        onClick={(e) => openPicker(e.currentTarget)}
      />
    </span>
  )
}
