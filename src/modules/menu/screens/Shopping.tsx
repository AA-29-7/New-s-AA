import { useState } from 'react'
import { CheckCircle, cx } from '../../../shared/ui'
import { weekDays, weekStart } from '../logic'
import { Header } from '../parts/Header'
import { WeekNav } from '../parts/WeekNav'
import { useMenu } from '../store'

export function ShoppingScreen() {
  const menu = useMenu()
  const [week, setWeek] = useState(() => weekStart(new Date()))
  const [name, setName] = useState('')
  const lines = menu.shopping(week)
  const days = new Set(weekDays(week))
  /** Recettes de la semaine sans ingrédients : elles manquent à la liste. */
  const missing = menu.recipes.filter((r) => !r.ingredients.length && menu.meals.some((m) => m.recipeId === r.id && days.has(m.date)))
  // Rien n'est modifiable avant d'avoir lu la base : une liste vide écraserait l'existante.
  if (menu.loading)
    return (
      <div className="page menu">
        <Header title="Courses" />
        <p className="muted">Chargement…</p>
      </div>
    )
  return (
    <div className="page menu">
      <Header title="Courses" />
      <WeekNav week={week} onChange={setWeek} />
      {missing.length > 0 && (
        <p className="banner" role="status">
          Sans ingrédients, donc absents de la liste : {missing.map((r) => r.name).join(', ')}.
        </p>
      )}
      <form
        className="menu__inline"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) menu.addItem(week, name.trim())
          setName('')
        }}
      >
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ajouter un article" aria-label="Ajouter un article" />
        <button type="submit" className="btn btn--primary">
          Ajouter
        </button>
      </form>
      {lines.length ? (
        <ul className="card menu__list">
          {lines.map((l, i) => (
            <li key={l.id} className={cx('row', i === 0 && 'row--first')}>
              <CheckCircle checked={l.checked} label={l.name} person={menu.me} onToggle={() => menu.check(week, l, !l.checked)} />
              <span className="row__body">
                <span className={cx('row__title', l.checked && 'row__title--done')}>{l.name}</span>
                {l.qty.length > 0 && <span className="meta"> · {l.qty.join(' + ')}</span>}
              </span>
              {l.manual && (
                <button type="button" className="btn btn--text" onClick={() => menu.removeItem(l.id)} aria-label={`Retirer ${l.name}`}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">La liste se remplit avec les recettes placées dans la semaine.</p>
      )}
    </div>
  )
}
