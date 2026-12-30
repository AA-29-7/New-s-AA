import type { repo as dataRepo } from '../../lib/data/repo'
import type { CustomMood, JournalDoc } from './types'

type JournalRepo = ReturnType<typeof dataRepo<JournalDoc>>

/** Le défaut du dépôt est « partagé » : tout ce que le Journal écrit est forcé en privé. */
const PRIVATE = { visibility: 'private' as const }

export function journalWrites(repo: JournalRepo, uid: string) {
  const pageId = (date: string) => `${uid}_${date}`
  const moodsId = `${uid}_humeurs`
  return {
    async setText(date: string, field: 'proud' | 'story', value: string) {
      await repo.upsert(pageId(date), { date, [field]: value, ...PRIVATE })
    },
    async setStars(date: string, stars: number) {
      await repo.upsert(pageId(date), { date, stars, ...PRIVATE })
    },
    /** Les deux écritures partent ensemble : hors connexion, attendre la première bloquerait la seconde. */
    async toggleMood(date: string, moodId: string, on: boolean) {
      await Promise.all([
        repo.arrayToggle(pageId(date), 'moods', moodId, on, PRIVATE),
        repo.upsert(pageId(date), { date, ...PRIVATE }),
      ])
    },
    async saveMood(id: string, mood: CustomMood) {
      await repo.upsert(moodsId, { custom: { [id]: mood }, ...PRIVATE })
    },
    async hideMood(id: string) {
      await repo.upsert(moodsId, { custom: { [id]: { hidden: true } }, ...PRIVATE })
    },
  }
}
