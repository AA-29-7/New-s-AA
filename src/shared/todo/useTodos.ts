/** Mes trucs à faire : un document privé par truc dans `userPrefs` (`todo_<uid>_…`). */
import { useMemo } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { isoDate } from '../lib/dates'
import { useToday } from '../lib/useToday'
import { visibleTodos, type Todo } from './logic'

type TodoDoc = BaseDoc & Todo

const fire = (p: Promise<unknown>) => void p.catch((e) => reportDataError('userPrefs', e))

export function useTodos() {
  const { uid } = useScope()
  const day = isoDate(useToday())
  const { docs, loading } = useCollection<TodoDoc>('userPrefs')
  const prefs = useRepo<TodoDoc>('userPrefs')
  const prefix = `todo_${uid}_`
  const todos = useMemo(() => visibleTodos(docs.filter((d) => d.id.startsWith(prefix)), day), [docs, prefix, day])

  return {
    todos,
    loading,
    add(text: string) {
      const clean = text.trim()
      if (!clean) return
      const now = Date.now().toString(36)
      const id = `${prefix}${now}${Math.random().toString(36).slice(2, 6)}`
      fire(prefs.upsert(id, { text: clean, doneOn: null, createdAt: new Date().toISOString(), ownerId: uid, visibility: 'private' }))
    },
    toggle(t: Todo) {
      fire(prefs.upsert(t.id, { doneOn: t.doneOn ? null : day, ownerId: uid, visibility: 'private' }))
    },
    remove(id: string) {
      fire(prefs.remove(id))
    },
  }
}
