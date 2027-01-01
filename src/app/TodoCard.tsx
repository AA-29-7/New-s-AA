import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { doneOn, todayHabits } from '../modules/habitudes/logic'
import { useHabitsData } from '../modules/habitudes/store'
import { useMenu } from '../modules/menu/store'
import { entriesFor, label, type Period } from '../modules/recap/period'
import { useSeen } from '../modules/recap/seen'
import { isoDate } from '../shared/lib/dates'
import { useToday } from '../shared/lib/useToday'
import { usePerson } from '../shared/person'
import { useQuests } from '../shared/quest/useQuests'
import { autoLines, dinnerPlanned } from '../shared/todo/logic'
import { useTodos } from '../shared/todo/useTodos'
import { CheckCircle, cx } from '../shared/ui'
import '../shared/todo/todo.css'

/** Même titre que la carte du récap sur l'accueil. */
const recapTitle = (p: Period) => {
  if (p.kind === 'year') return `Le récap ${p.key}`
  const month = label(p).split(' ')[0].toLowerCase()
  return `Le récap ${/^[ao]/.test(month) ? 'd’' : 'de '}${month}`
}

const toQuest = () => {
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.querySelector('.home-block[data-id="quest"]')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
}

/** « 📌 À faire » : ce qui m'attend (lu dans les modules) et mes propres trucs. */
export function TodoCard() {
  const { me } = usePerson()
  const today = useToday()
  const day = isoDate(today)
  const quests = useQuests()
  const habits = useHabitsData()
  const menu = useMenu()
  const { isAway } = useSeen()
  const { todos, loading, add, toggle, remove } = useTodos()
  const [text, setText] = useState('')

  const dinner = menu.meal(day, 'soir')
  const lines = autoLines({
    me,
    // Tant qu'une source charge, ses lignes sont absentes plutôt que fausses.
    day: quests.loading ? 99 : quests.day,
    isLastDay: !quests.loading && quests.isLastDay,
    chooser: quests.chooser,
    quest: quests.loading ? undefined : quests.current,
    habitsLeft: habits.loading
      ? 0
      : todayHabits(habits.habits, habits.history, me, day, habits.today).filter((h) => !doneOn(h, habits.history[h.id] ?? {}, day, me)).length,
    mealPlanned: menu.loading || dinnerPlanned(dinner, menu.recipes),
    recaps: entriesFor(today)
      .filter((p) => !isAway(p))
      .map((p) => ({ key: p.key, title: recapTitle(p) })),
  })
  const ready = !(loading || quests.loading || habits.loading || menu.loading)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    add(text)
    setText('')
  }

  return (
    <section className="card todo" aria-label="À faire">
      <h2 className="todo__title">📌 À faire</h2>
      <ul className="todo__list">
        {lines.map((l) => (
          <li key={l.id}>
            {l.to === 'quest' ? (
              <button type="button" className="todo__line" onClick={toQuest}>
                <span>{l.label}</span>
                <span aria-hidden="true">›</span>
              </button>
            ) : (
              <Link to={l.to} className="todo__line">
                <span>{l.label}</span>
                <span aria-hidden="true">›</span>
              </Link>
            )}
          </li>
        ))}
        {todos.map((t) => (
          <li key={t.id} className="todo__item">
            <CheckCircle checked={!!t.doneOn} label={t.text} onToggle={() => toggle(t)} />
            <span className={cx('todo__text', t.doneOn && 'todo__text--done')}>{t.text}</span>
            <button type="button" className="todo__remove" aria-label={`Supprimer ${t.text}`} onClick={() => remove(t.id)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      {ready && lines.length === 0 && todos.length === 0 && <p className="muted">Rien ne t’attend.</p>}
      <form className="todo__add" onSubmit={submit}>
        <input className="field" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Ajouter un truc…" aria-label="Ajouter un truc à faire" />
        <button type="submit" className="btn btn--secondary" aria-label="Ajouter" disabled={!text.trim()}>
          +
        </button>
      </form>
    </section>
  )
}
