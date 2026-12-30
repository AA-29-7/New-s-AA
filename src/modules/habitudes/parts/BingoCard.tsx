import { useState } from 'react'
import { useCollection, usePeople, useRepo, type BaseDoc } from '../../../lib/data'
import { isoDate } from '../../../shared/lib/dates'
import { PERSONS, nameOf, usePerson, type Person } from '../../../shared/person'
import { Sheet, cx, useToast } from '../../../shared/ui'
import { BINGO_MONTH, DEFAULT_CELLS, bingoPhase, isDone, lineCount, toggleCell, winners, type Cell, type Done } from '../bingo'
import { EMOJIS } from '../data/demo'
import { useHabits } from '../store'

/** `habitBingos/2027-01` : la grille (commune). `habitBingos/2027-01_<uid>` : les cases cochées par une personne. */
interface BingoDoc extends BaseDoc {
  month: string
  cells?: Record<string, Cell>
  done?: Done
}

const fire = (p: Promise<unknown>) => void p.catch((e) => console.error('Écriture refusée', e))

export function BingoCard() {
  const { me } = usePerson()
  const { people, uidOf } = usePeople()
  const { today } = useHabits()
  const toast = useToast()
  const { docs, loading, error } = useCollection<BingoDoc>('habitBingos', { eq: { month: BINGO_MONTH } })
  const repo = useRepo<BingoDoc>('habitBingos')
  const [editing, setEditing] = useState(false)
  const [edit, setEdit] = useState<{ i: number; emoji: string; text: string } | null>(null)
  const phase = bingoPhase(today)
  if (phase === 'over' || loading) return null

  if (error) {
    return (
      <section className="card csec" aria-label="Bingo de janvier">
        <strong>Bingo de janvier</strong>
        <p className="meta">Impossible de charger la grille. Recharge l’application.</p>
      </section>
    )
  }

  const grid = docs.find((d) => d.ownerId == null)
  const cells = DEFAULT_CELLS.map((c, i) => grid?.cells?.[i] ?? c)
  const done: Record<Person, Done> = { alex: {}, antoine: {} }
  for (const d of docs) {
    const person = d.ownerId ? people[d.ownerId] : undefined
    if (person) done[person] = d.done ?? {}
  }
  const won = winners(done)

  const ticked = (i: number) => PERSONS.some((p) => isDone(done[p][i]))
  const locked = () => toast('Case déjà cochée : elle ne change plus')

  const press = (i: number) => {
    // Avant janvier, on ne fait que préparer la grille.
    if (editing || phase === 'soon') {
      // Une case déjà cochée ne change plus de défi.
      if (ticked(i)) return locked()
      return setEdit({ i, ...cells[i] })
    }
    fire(repo.upsert(`${BINGO_MONTH}_${uidOf(me)}`, { month: BINGO_MONTH, done: { [i]: toggleCell(done[me][i], isoDate(today)) } }))
  }

  const save = () => {
    if (!edit || !edit.text.trim()) return
    // L'autre a pu la cocher pendant que la feuille était ouverte.
    if (ticked(edit.i)) {
      setEdit(null)
      return locked()
    }
    fire(repo.upsert(BINGO_MONTH, { month: BINGO_MONTH, ownerId: null, cells: { [edit.i]: { emoji: edit.emoji, text: edit.text.trim() } } }))
    setEdit(null)
  }

  return (
    <section className="card csec" aria-label="Bingo de janvier">
      <div className="spread">
        <strong>Bingo de janvier</strong>
        {phase === 'on' && (
          <button type="button" className="link-btn" onClick={() => setEditing((e) => !e)}>
            {editing ? 'Terminé' : 'Modifier la grille'}
          </button>
        )}
      </div>
      <p className="meta">
        {phase === 'soon'
          ? 'Commence le 1er janvier. Touche une case pour la changer : vous la remplissez à deux.'
          : editing
            ? 'Touche une case pour changer son défi.'
            : 'Touche une case quand tu l’as réussie. Trois alignées : bingo !'}
      </p>
      <div className="hbingo">
        {cells.map((c, i) => (
          <button
            key={i}
            type="button"
            className={cx('hbingo__cell', isDone(done[me][i]) && 'is-mine')}
            aria-pressed={isDone(done[me][i])}
            aria-label={`${c.text}${PERSONS.filter((p) => isDone(done[p][i])).map((p) => `, fait par ${nameOf(p)}`).join('')}`}
            onClick={() => press(i)}
          >
            <span className="hbingo__emoji">{c.emoji}</span>
            <span>{c.text}</span>
            <span className="dots" aria-hidden="true">
              {PERSONS.map((p) => (
                <span key={p} className={cx('dot', !isDone(done[p][i]) && 'dot--hollow')} data-person={p} />
              ))}
            </span>
          </button>
        ))}
      </div>
      {phase === 'on' && (
        <p className="meta">
          {won.length === 0 ? 'Pas encore de ligne complète.' : `🏆 Première ligne : ${won.map(nameOf).join(' et ')}.`}{' '}
          {PERSONS.map((p) => `${nameOf(p)} : ${lineCount(done[p]) === 8 ? 'grand chelem !' : `${lineCount(done[p])} ligne(s)`}`).join(' · ')}
        </p>
      )}
      <Sheet open={edit !== null} onClose={() => setEdit(null)} title="Changer la case" closeLabel="Annuler">
        {edit && (
          <>
            <input className="field field--accent" aria-label="Défi de la case" maxLength={40} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} />
            <div className="emojigrid">
              {EMOJIS.map((e) => (
                <button key={e} type="button" className={cx('emojigrid__item emoji', e === edit.emoji && 'is-active')} aria-pressed={e === edit.emoji} onClick={() => setEdit({ ...edit, emoji: e })}>
                  {e}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn--primary btn--block" aria-disabled={!edit.text.trim()} onClick={save}>
              Enregistrer
            </button>
          </>
        )}
      </Sheet>
    </section>
  )
}
