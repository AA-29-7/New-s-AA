import { useState } from 'react'
import { Sheet, useToast } from '../../../shared/ui'
import { filmId } from '../logic'
import type { Bobine } from '../store'
import type { ListId, Title } from '../types'

/** « Ajouter à une liste » : la commune ou la mienne. */
export function AddToList({ title, bobine }: { title: Title; bobine: Bobine }) {
  const [picking, setPicking] = useState(false)
  const toast = useToast()
  const lists: [ListId, string][] = [
    ['commune', 'Liste commune'],
    [bobine.me, 'Ma liste'],
  ]

  const add = (list: ListId, label: string) => {
    bobine.add(title, list)
    toast(`Ajouté : ${label.toLowerCase()}`)
    setPicking(false)
  }

  return (
    <>
      <button type="button" className="btn btn--outline btn--block" onClick={() => setPicking(true)}>
        Ajouter à une liste
      </button>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Ajouter à une liste">
        {lists.map(([list, label]) => {
          const there = bobine.films.some((f) => f.id === filmId(list, title.kind, title.tmdbId))
          return (
            <button key={list} type="button" className="btn btn--secondary btn--block" disabled={there} onClick={() => add(list, label)}>
              {there ? `${label} : déjà dedans` : label}
            </button>
          )
        })}
      </Sheet>
    </>
  )
}
