import { useState, type FormEvent } from 'react'
import { docValue } from '../places'

/** Une ligne de saisie avec son bouton « Ajouter » ; `second` ajoute un deuxième champ. */
export function QuickAdd({ first, second, button, onAdd }: { first: string; second?: string; button: string; onAdd(a: string, b: string): void }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!a.trim()) return
    onAdd(a.trim(), b.trim())
    setA('')
    setB('')
  }
  return (
    <form className="stack stack--sm" onSubmit={submit}>
      <input className="field" placeholder={first} aria-label={first} value={a} onChange={(e) => setA(e.target.value)} />
      {second && <input className="field" placeholder={second} aria-label={second} value={b} onChange={(e) => setB(e.target.value)} />}
      <button type="submit" className="btn btn--dashed btn--block">
        {button}
      </button>
    </form>
  )
}

/** Un document : son nom, son numéro, son lien. */
export function DocumentAdd({ onAdd }: { onAdd(label: string, value: string): void }) {
  const [label, setLabel] = useState('')
  const [number, setNumber] = useState('')
  const [link, setLink] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!label.trim()) return
    onAdd(label.trim(), docValue(number, link))
    setLabel('')
    setNumber('')
    setLink('')
  }
  return (
    <form className="stack stack--sm" onSubmit={submit}>
      <input className="field" placeholder="Document (billet, réservation…)" value={label} onChange={(e) => setLabel(e.target.value)} />
      <input className="field" placeholder="Numéro" value={number} onChange={(e) => setNumber(e.target.value)} />
      <input className="field" type="url" placeholder="Lien (https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
      <button type="submit" className="btn btn--dashed btn--block">
        + Ajouter le document
      </button>
    </form>
  )
}
