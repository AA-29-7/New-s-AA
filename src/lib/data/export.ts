import { COLLECTIONS, type CollectionName } from './types'
import { repo, type Scope } from './repo'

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
 * Sans le Journal ni la Vision (et ses photos) : ce fichier est fait pour pouvoir être transmis.
 */
const PRIVATE: CollectionName[] = ['journalEntries', 'vision', 'visionPhotos']

export async function exportAll(scope: Scope): Promise<ExportFile> {
  const entries = await Promise.all(
    COLLECTIONS.filter((name) => !PRIVATE.includes(name)).map(async (name) => [name, await repo(name, scope).listFromServer()] as const),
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
