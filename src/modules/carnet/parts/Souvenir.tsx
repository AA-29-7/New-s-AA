import { useState } from 'react'
import { PERSONS, nameOf, usePerson } from '../../../shared/person'
import { Sticker, useToast } from '../../../shared/ui'
import { canRemember, souvenirs } from '../logic'
import { useCarnet } from '../store'
import type { Trip } from '../types'
import { useConfetti } from './bits'

/** Souvenir préféré : chacun écrit le sien, les deux se découvrent quand les deux ont répondu. */
export function Souvenir({ trip }: { trip: Trip }) {
  const { me, other } = usePerson()
  const carnet = useCarnet()
  const toast = useToast()
  const confetti = useConfetti()
  const [draft, setDraft] = useState<string | null>(null)
  const { answered, shown } = souvenirs(trip)
  const ask = canRemember(trip, me)
  const shared = trip.owner === 'both'
  const mine = trip.memories?.[me] ?? ''
  if (!ask && shown.length === 0 && !trip.memory) return null

  const editing = ask && (draft !== null || !mine)
  const save = () => {
    const text = (draft ?? '').trim()
    if (!text) {
      toast('Écris ton souvenir d’abord')
      return
    }
    carnet.setMemory(trip.id, text)
    setDraft(null)
    const reveals = shared && !mine && answered.includes(other)
    if (reveals) confetti()
    toast(reveals ? 'Souvenirs révélés !' : 'Souvenir gardé')
  }

  return (
    <div className="inset souvenir">
      <Sticker emoji="💛" color="honey" size={34} rotate={-4} />
      <div className="stack stack--sm souvenir__body">
        <div className="spread">
          <span className="eyebrow">Souvenir préféré</span>
          {ask && shared && <span className="tag">{answered.length}/{PERSONS.length}</span>}
        </div>
        {shown.map((s) => (
          <p key={s.who} className="quote">
            {shared && `${nameOf(s.who)} : `}« {s.text} »
          </p>
        ))}
        {shown.length === 0 && trip.memory && <p className="quote">« {trip.memory} »</p>}
        {shown.length === 0 && mine && !editing && <p className="quote">« {mine} »</p>}
        {ask && shared && shown.length === 0 && (
          <p className="meta">
            {answered.includes(other) ? `${nameOf(other)} a répondu. Écris le tien pour le découvrir.` : `Les deux souvenirs se révèlent quand ${nameOf(other)} et toi avez répondu.`}
          </p>
        )}
        {editing ? (
          <>
            <textarea className="field" aria-label="Ton souvenir préféré" placeholder="Ton moment préféré du voyage…" value={draft ?? mine} onChange={(e) => setDraft(e.target.value)} />
            <button type="button" className="btn btn--secondary btn--block" onClick={save}>
              Garder ce souvenir
            </button>
          </>
        ) : (
          ask && (
            <button type="button" className="link-btn link-btn--soft" onClick={() => setDraft(mine)}>
              Modifier le mien
            </button>
          )
        )}
      </div>
    </div>
  )
}
