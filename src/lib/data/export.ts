import { COLLECTIONS, type CollectionName } from './types'
import { repo, type Scope } from './repo'

/** Collections jamais sauvegardées. */
const NOT_EXPORTED: CollectionName[] = ['journalEntries', 'financeDocs', 'vision', 'visionPhotos']

export interface ExportFile {
  version: 1
  exportedAt: string
  hid: string
  uid: string
  collections: Partial<Record<CollectionName, unknown[]>>
}

/**
 * Export JSON de ce que l'utilisateur peut lire (documents communs + les siens),
 * photos des voyages incluses (stockées dans la collection tripPhotos).
 * Sans le Journal, « Mes finances » ni la Vision (et ses photos) : ce fichier est fait pour pouvoir être transmis.
 * (Les finances sont de plus interdites à Alex : les lire ferait échouer tout son export.)
 */
export async function exportAll(scope: Scope): Promise<ExportFile> {
  const entries = await Promise.all(
    COLLECTIONS.filter((name) => !NOT_EXPORTED.includes(name)).map(async (name) => [name, await repo(name, scope).listFromServer()] as const),
  )
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    hid: scope.hid,
    uid: scope.uid,
    collections: Object.fromEntries(entries) as ExportFile['collections'],
  }
}

export function downloadJson(data: ExportFile, filename = `new-aas-export-${data.exportedAt.slice(0, 10)}.json`) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // Sur iPhone, libérer l'adresse tout de suite annule le téléchargement.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
