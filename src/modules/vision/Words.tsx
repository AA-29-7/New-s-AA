import { useState, type FormEvent } from 'react'
import type { VisionStore } from './store'

export function Words({ store }: { store: VisionStore }) {
  const { words, setWords, loading } = store
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    const word = text.trim()
    if (!word || words.includes(word)) return
    setWords([...words, word])
    setText('')
  }

  return (
    <section className="vision__words" aria-label="Mes mots">
      <ul className="vision__cloud">
        {words.map((w) => (
          <li key={w}>
            {editing ? (
              <button type="button" className="chip" onClick={() => setWords(words.filter((x) => x !== w))} aria-label={`Retirer ${w}`}>
                {w} ✕
              </button>
            ) : (
              w
            )}
          </li>
        ))}
      </ul>
      {editing && (
        <form className="vision__add" onSubmit={add}>
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={30} placeholder="Un mot…" aria-label="Nouveau mot" />
          <button type="submit" className="btn btn--surface btn--compact" aria-label="Ajouter le mot">
            +
          </button>
        </form>
      )}
      <button type="button" className="btn btn--text" disabled={loading} onClick={() => setEditing(!editing)}>
        {editing ? 'Terminé' : words.length ? '✎ Mes mots' : '+ Mes mots'}
      </button>
    </section>
  )
}
