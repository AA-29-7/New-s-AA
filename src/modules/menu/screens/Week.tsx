import { useState } from 'react'
import { capitalize, isoDate, parseIso } from '../../../shared/lib/dates'
import { useToday } from '../../../shared/lib/useToday'
import { Chip, Sheet, cx } from '../../../shared/ui'
import { excluded, fold, weekDays, weekStart } from '../logic'
import { Header } from '../parts/Header'
import { WeekNav } from '../parts/WeekNav'
import { useMenu, type Menu } from '../store'
import type { Slot } from '../types'

const SLOTS: [Slot, string][] = [
  ['midi', 'Midi'],
  ['soir', 'Soir'],
]
const dayName = (iso: string) => capitalize(parseIso(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }))

function MealPicker({ menu, date, slot, onClose }: { menu: Menu; date: string; slot: Slot; onClose: () => void }) {
  const meal = menu.meal(date, slot)
  const [text, setText] = useState(meal?.text ?? '')
  const [search, setSearch] = useState('')
  const choose = (recipeId: string | null, value: string) => {
    menu.setMeal(date, slot, { recipeId, text: value })
    onClose()
  }
  const list = menu.recipes.filter((r) => fold(r.name).includes(fold(search)))
  return (
    <Sheet open onClose={onClose} title={`${dayName(date)}, ${slot}`}>
      <form
        className="menu__inline"
        onSubmit={(e) => {
          e.preventDefault()
          // Champ vide : on referme sans toucher à la case (« Vider cette case » sert à effacer).
          if (text.trim()) choose(null, text)
          else onClose()
        }}
      >
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écrire un plat" aria-label="Plat" />
        <button type="submit" className="btn btn--primary">
          OK
        </button>
      </form>
      {menu.recipes.length > 6 && (
        <input className="field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Chercher une recette" aria-label="Chercher une recette" />
      )}
      <div className="chips chips--wrap">
        {list.map((r) => (
          <Chip key={r.id} active={meal?.recipeId === r.id} onClick={() => choose(r.id, '')}>
            {r.name}
            {excluded(r.ingredients, menu.exclude).length > 0 && ' ⚠️'}
          </Chip>
        ))}
      </div>
      {meal && (
        <button type="button" className="btn btn--danger" onClick={() => choose(null, '')}>
          Vider cette case
        </button>
      )}
    </Sheet>
  )
}

export function WeekScreen() {
  const menu = useMenu()
  const today = isoDate(useToday())
  const [week, setWeek] = useState(() => weekStart(new Date()))
  const [open, setOpen] = useState<{ date: string; slot: Slot } | null>(null)
  // Rien n'est modifiable avant d'avoir lu la base : une liste vide écraserait l'existante.
  if (menu.loading)
    return (
      <div className="page menu">
        <Header title="Au menu" />
        <p className="muted">Chargement…</p>
      </div>
    )
  return (
    <div className="page menu">
      <Header title="Au menu" />
      <WeekNav week={week} onChange={setWeek} />
      <div className="grid-auto">
        {weekDays(week).map((date) => (
          <section key={date} className={cx('card card--md', date === today && 'menu__today')}>
            <h2 className="eyebrow">{dayName(date)}</h2>
            {SLOTS.map(([slot, label]) => {
              const meal = menu.meal(date, slot)
              const name = menu.recipes.find((r) => r.id === meal?.recipeId)?.name || meal?.text
              return (
                <button key={slot} type="button" className="row menu__slot" onClick={() => setOpen({ date, slot })}>
                  <span className="meta menu__slotname">{label}</span>
                  <span className={cx('row__body', !name && 'muted')}>{name || '+ Ajouter'}</span>
                </button>
              )
            })}
          </section>
        ))}
      </div>
      {open && <MealPicker menu={menu} {...open} onClose={() => setOpen(null)} />}
    </div>
  )
}
