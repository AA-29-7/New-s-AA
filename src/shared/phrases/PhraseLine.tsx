import { useState, type FormEvent } from 'react'
import { QUOTES } from '../home/content'
import { dayIndex } from '../lib/dates'
import { useToday } from '../lib/useToday'
import { Sheet } from '../ui'
import { usePhrases } from './usePhrases'
import './phrases.css'

/** La ligne d'info d'Alex ; la toucher ouvre « Mes phrases ». */
export function PhraseLine() {
  const { phrases, line, add, remove } = usePhrases(dayIndex(useToday()), QUOTES)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  if (!line) return null

  const said = `« ${line.text} »${line.author ? ` ${line.author}` : ''}`
  const submit = (e: FormEvent) => {
    e.preventDefault()
    add(text)
    setText('')
  }

  return (
    <>
      <button type="button" className="phrase home__info" aria-label={`${said}. Mes phrases`} onClick={() => setOpen(true)}>
        {said}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Mes phrases">
        <p className="muted">Tes phrases deux jours sur trois, une citation célèbre le troisième.</p>
        <form className="phrases__add" onSubmit={submit}>
          <input className="field" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Écrire une phrase…" aria-label="Écrire une phrase" />
          <button type="submit" className="btn btn--secondary" aria-label="Ajouter" disabled={!text.trim()}>
            +
          </button>
        </form>
        <ul className="phrases__list">
          {phrases.map((p) => (
            <li key={p.id} className="phrases__item">
              <span>{p.text}</span>
              <button type="button" className="phrases__remove" aria-label={`Supprimer ${p.text}`} onClick={() => remove(p.id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  )
}
