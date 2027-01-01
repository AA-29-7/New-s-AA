// Règles de la Déco du QG : lisible par les deux, écrite par son seul propriétaire.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import { COLLECTIONS, type BaseDoc } from '../src/lib/data/types'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
const PROJECT = 'demo-deco'
const apps: FirebaseApp[] = []
let n = 0
function clientAs(uid: string): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `d${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, HOST, Number(PORT), { mockUserToken: uid === 'admin' ? 'owner' : { sub: uid, user_id: uid } })
  return db
}
interface Doc extends BaseDoc { color?: string }
const style = (uid: string) => makeRepo(clientAs(uid))<Doc>('userStyle', { hid: 'foyer', uid })
const denied = { code: 'permission-denied' }

beforeAll(async () => {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  await setDoc(doc(clientAs('admin'), 'households', 'foyer'), { members: { alice: 'member', bob: 'member' } })
})
afterAll(() => Promise.all(apps.map(deleteApp)))

describe('déco', () => {
  it('l’autre ne peut pas la créer d’avance', async () => {
    for (const ownerId of ['bob', 'alice', null]) {
      await expect(style('bob').upsert('alice', { ownerId, visibility: 'household', color: '#000000' })).rejects.toMatchObject(denied)
    }
  })
  it('chacun écrit la sienne et lit celle de l’autre', async () => {
    await style('alice').upsert('alice', { ownerId: 'alice', visibility: 'household', color: '#a8325e' })
    expect((await style('bob').get('alice'))!.color).toBe('#a8325e')
  })
  it('l’autre ne peut ni la modifier ni la supprimer', async () => {
    for (const ownerId of ['bob', 'alice']) {
      await expect(style('bob').upsert('alice', { ownerId, visibility: 'household', color: '#000000' })).rejects.toMatchObject(denied)
    }
    await expect(style('bob').remove('alice')).rejects.toMatchObject(denied)
  })
  it('reste partagée', async () => {
    await expect(style('alice').upsert('alice', { ownerId: 'alice', visibility: 'private' })).rejects.toMatchObject(denied)
  })
  it('fait partie de l’export', () => {
    expect(COLLECTIONS).toContain('userStyle')
  })
})
