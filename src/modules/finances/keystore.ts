/**
 * Clé privée de cet appareil : une `CryptoKey` non extractible dans IndexedDB, liée à l'uid.
 * Chargé au démarrage de l'application (registre des modules) : la déconnexion, ou un autre compte,
 * l'efface aussitôt. Aucune lecture Firestore ici.
 */
import { useSyncExternalStore } from 'react'
import { onUserChange } from '../../lib/data'
import type { CleOuverte } from './crypto'

export type Gardee = CleOuverte & { uid: string }

const BASE = 'qg-finances'
const TABLE = 'cle'

/** `undefined` : pas encore lue. */
let courante: Gardee | null | undefined
const abonnes = new Set<() => void>()
const publier = (v: Gardee | null) => {
  courante = v
  abonnes.forEach((f) => f())
}

function transaction<T>(mode: IDBTransactionMode, action: (t: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const ouverture = indexedDB.open(BASE, 1)
    ouverture.onupgradeneeded = () => ouverture.result.createObjectStore(TABLE)
    ouverture.onerror = () => reject(ouverture.error)
    ouverture.onsuccess = () => {
      const db = ouverture.result
      const t = db.transaction(TABLE, mode)
      const demande = action(t.objectStore(TABLE))
      t.oncomplete = () => {
        db.close()
        resolve(demande.result as T)
      }
      t.onerror = t.onabort = () => {
        db.close()
        reject(t.error)
      }
    }
  })
}

// Sans IndexedDB (navigation privée stricte), la clé reste en mémoire jusqu'à la fermeture.
const effacer = () => transaction('readwrite', (t) => t.delete('moi')).catch(() => {})

export async function garder(cle: Gardee) {
  publier(cle)
  await transaction('readwrite', (t) => t.put(cle, 'moi')).catch(() => {})
}

/** Les autres onglets oublient aussi la clé qu'ils ont en mémoire. */
const onglets = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(BASE) : null
if (onglets) onglets.onmessage = () => publier(null)

export async function verrouiller() {
  publier(null)
  onglets?.postMessage('verrouiller')
  await effacer()
}

if (typeof indexedDB !== 'undefined') {
  onUserChange(async (user) => {
    const lue = courante ?? (await transaction<Gardee | undefined>('readonly', (t) => t.get('moi')).catch(() => undefined))
    if (lue && lue.uid === user?.uid) publier(lue)
    // Rien à effacer : ne pas verrouiller les autres onglets, l'un d'eux est peut-être en train d'écrire la clé.
    else if (user && !lue) publier(null)
    else await verrouiller()
  })
} else {
  courante = null
}

export function useCleLocale() {
  return useSyncExternalStore(
    (cb) => {
      abonnes.add(cb)
      return () => abonnes.delete(cb)
    },
    () => courante,
  )
}
