// Règles de la Vision : strictement privée, photos comprises.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import type { BaseDoc } from '../src/lib/data/types'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
const PROJECT = 'demo-vision'
const apps: FirebaseApp[] = []
let n = 0
function clientAs(uid: string): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `v${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, HOST, Number(PORT), { mockUserToken: uid === 'admin' ? 'owner' : { sub: uid, user_id: uid } })
  return db
}
interface Doc extends BaseDoc { name?: string; objectiveId?: string }
const denied = { code: 'permission-denied' }

beforeAll(async () => {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  await setDoc(doc(clientAs('admin'), 'households', 'foyer'), { members: { alice: 'member', bob: 'member' } })
})
afterAll(() => Promise.all(apps.map(deleteApp)))

describe.each(['vision', 'visionPhotos'] as const)('%s', (name) => {
  const col = (uid: string) => makeRepo(clientAs(uid))<Doc>(name, { hid: 'foyer', uid })

  it('créé privé par la personne, invisible pour l’autre', async () => {
    await col('alice').upsert('alice_x', { ownerId: 'alice', visibility: 'private', objectiveId: 'o1', name: 'a' })
    expect(await col('alice').list()).toHaveLength(1)
    expect(await col('alice').listEq({ objectiveId: 'o1' })).toHaveLength(1)
    expect(await col('bob').list()).toEqual([])
    await expect(col('bob').get('alice_x')).rejects.toMatchObject(denied)
    await expect(col('bob').upsert('alice_x', { name: 'b' })).rejects.toMatchObject(denied)
  })
  it('partagé, commun ou au nom de l’autre : refusé', async () => {
    await expect(col('alice').upsert('p1', { ownerId: 'alice', visibility: 'household' })).rejects.toMatchObject(denied)
    await expect(col('alice').upsert('p2', { ownerId: null, visibility: 'private' })).rejects.toMatchObject(denied)
    await expect(col('bob').upsert('p3', { ownerId: 'alice', visibility: 'private' })).rejects.toMatchObject(denied)
  })
})
