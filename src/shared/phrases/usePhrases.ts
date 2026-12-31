/**
 * Les phrases d'Alex : un document privé par phrase dans `userPrefs` (`phrase_<uid>_…`), et la place
 * dans le tour (`phrase_turn_<uid>`), partagée entre ses appareils.
 */
import { useEffect, useMemo, useState } from 'react'
import { reportDataError, useCollection, useRepo, useScope, type BaseDoc } from '../../lib/data'
import { useStored } from '../lib/localStore'
import { lineOfDay, sortPhrases, type Line, type Phrase, type Turn } from './logic'

type PhraseDoc = BaseDoc & Phrase & Partial<Turn>

/** Au-delà, on fait avec ce qu'on a : réseau annoncé mais muet. */
const PATIENCE = 3000

const fire = (p: Promise<unknown>) => void p.catch((e) => reportDataError('userPrefs', e))

export function usePhrases(day: number, quotes: [string, string][]) {
  const { uid } = useScope()
  const { docs, loading, fromCache, error } = useCollection<PhraseDoc>('userPrefs', { metadata: true })
  const prefs = useRepo<PhraseDoc>('userPrefs')
  const prefix = `phrase_${uid}_`
  const turnId = `phrase_turn_${uid}`
  const phrases = useMemo(() => sortPhrases(docs.filter((d) => d.id.startsWith(prefix))), [docs, prefix])

  const [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE)
    return () => clearTimeout(timer)
  }, [])
  // Le cache peut retarder sur l'autre appareil : on attend le serveur, sauf hors ligne.
  const sure = !loading && !error && (!fromCache || !navigator.onLine || late)

  const doc = docs.find((d) => d.id === turnId)
  const turn = typeof doc?.day === 'number' && typeof doc.after === 'string' ? { day: doc.day, after: doc.after } : undefined
  const next = sure ? lineOfDay(day, phrases, quotes, turn) : undefined

  // La ligne du jour reste sur le téléphone : au retour, elle s'affiche sans attendre ni changer.
  const [pin, setPin] = useStored<(Line & { day: number }) | null>(`qg_phrase_day_${uid}`, null)
  const said = next?.line ?? (pin?.day === day ? pin : error ? lineOfDay(day, [], quotes).line : undefined)

  useEffect(() => {
    if (!next) return
    setPin({ day, ...next.line })
    if (next.turn && (next.turn.day !== turn?.day || next.turn.after !== turn.after)) {
      fire(prefs.upsert(turnId, { ...next.turn, ownerId: uid, visibility: 'private' }))
    }
  }, [day, next?.line.text, next?.line.author, next?.turn?.after, turn?.day, turn?.after])

  return {
    phrases,
    line: said,
    add(text: string) {
      const clean = text.trim()
      if (!clean) return
      const id = `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
      fire(prefs.upsert(id, { text: clean, createdAt: new Date().toISOString(), ownerId: uid, visibility: 'private' }))
    },
    remove(id: string) {
      fire(prefs.remove(id))
    },
  }
}
