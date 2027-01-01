import { useMemo, useRef } from 'react'
import { useCollection, useRepo, useScope } from '../../lib/data'
import { isoDate } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { useOnline } from '../../shared/ui'
import type { StickerColor } from '../../shared/ui/basics'
import { allMoods, newMood, pagesByDate, questionFor, textsLocked } from './logic'
import type { DayPage, JournalDoc } from './types'
import { journalWrites } from './writes'

/** Écritures lancées sans attendre : hors connexion, la promesse ne se résout qu'au retour du réseau. */
const fire = (p: Promise<unknown>) => void p.catch((e) => console.error('Écriture refusée', e))

export function useJournal() {
  const { uid } = useScope()
  const docs = useCollection<JournalDoc>('journalEntries', { metadata: true })
  // Une fois la page confirmée par le serveur, une coupure ne la referme pas en pleine frappe.
  const confirmed = useRef(false)
  if (!docs.loading && !docs.fromCache) confirmed.current = true
  const locked = textsLocked(confirmed.current, useOnline())
  const repo = useRepo<JournalDoc>('journalEntries')

  return useMemo(() => {
    const writes = journalWrites(repo, uid)
    const pages = pagesByDate(docs.docs, uid)
    const moods = allMoods(docs.docs.find((d) => d.id === `${uid}_humeurs`)?.custom)
    return {
      loading: docs.loading,
      error: docs.error,
      locked,
      pages,
      moods,
      page: (date: string): DayPage => pages[date] ?? { date, moods: [], proud: '', story: '', stars: 0 },
      setText(date: string, field: 'proud' | 'story', value: string) {
        fire(writes.setText(date, field, value))
      },
      setStars(date: string, stars: number) {
        fire(writes.setStars(date, stars))
      },
      toggleMood(date: string, moodId: string, on: boolean) {
        fire(writes.toggleMood(date, moodId, on))
      },
      addMood(label: string, emoji: string, color: StickerColor): boolean {
        const mood = newMood(label, emoji, color, moods)
        if (!mood) return false
        fire(writes.saveMood(`m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, mood))
        return true
      },
      hideMood(id: string) {
        fire(writes.hideMood(id))
      },
    }
  }, [uid, repo, docs.docs, docs.loading, docs.error, locked])
}

/** Carte de l'accueil : la question du jour seulement, aucune page n'est lue. */
export function useJournalSummary() {
  return { title: questionFor(isoDate(useToday()), 0) }
}
