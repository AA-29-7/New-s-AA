import { describe, expect, it, vi } from 'vitest'

const read: string[] = []
vi.mock('../../src/lib/data/repo', () => ({
  repo: (name: string) => ({
    listFromServer: async () => {
      read.push(name)
      return []
    },
  }),
}))

import { exportAll } from '../../src/lib/data/export'
import { COLLECTIONS } from '../../src/lib/data/types'

describe('sauvegarde', () => {
  it('ne contient pas le Journal, et ne le lit même pas', async () => {
    const file = await exportAll({ hid: 'foyer', uid: 'u' })
    expect(Object.keys(file.collections)).not.toContain('journalEntries')
    expect(read).not.toContain('journalEntries')
    expect(read).toContain('trips')
  })
  it('ne contient pas la Vision ni ses photos, privées', async () => {
    const file = await exportAll({ hid: 'foyer', uid: 'u' })
    expect(Object.keys(file.collections)).not.toContain('vision')
    expect(read).not.toContain('visionPhotos')
  })

  it('ne contient pas « Mes finances », et ne les lit même pas', async () => {
    const file = await exportAll({ hid: 'foyer', uid: 'u' })
    expect(Object.keys(file.collections)).not.toContain('financeDocs')
    expect(read).not.toContain('financeDocs')
    expect(COLLECTIONS).toContain('financeDocs')
  })
})
