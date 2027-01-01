// Règles du bingo : la grille est commune, chacun ne coche que ses cases.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import { COLLECTIONS, type BaseDoc } from '../src/lib/data/types'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
const PROJECT = 'demo-bingo'
const apps: FirebaseApp[] = []
let n = 0
function clientAs(uid: string): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `b${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, HOST, Number(PORT), { mockUserToken: uid === 'admin' ? 'owner' : { sub: uid, user_id: uid } })
  return db
}
interface Doc extends BaseDoc { cells?: Record<string, { emoji: string; text: string }>; done?: Record<string, string> }
const bingo = (uid: string) => makeRepo(clientAs(uid))<Doc>('habitBingos', { hid: 'foyer', uid })

beforeAll(async () => {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  await setDoc(doc(clientAs('admin'), 'households', 'foyer'), { members: { alice: 'member', bob: 'member' } })
})
afterAll(() => Promise.all(apps.map(deleteApp)))

describe('bingo', () => {
  it('la grille est modifiable par les deux, case par case', async () => {
    await bingo('alice').upsert('2027-01', { ownerId: null, cells: { 0: { emoji: '🏃', text: 'Courir' } } })
    await bingo('bob').upsert('2027-01', { ownerId: null, cells: { 1: { emoji: '📖', text: 'Lire' } } })
    expect(Object.keys((await bingo('alice').get('2027-01'))!.cells!)).toEqual(['0', '1'])
  })
  it('chacun ne coche que ses cases', async () => {
    await bingo('alice').upsert('2027-01_alice', { done: { 0: '2027-01-02' } })
    await expect(bingo('bob').upsert('2027-01_alice', { ownerId: 'alice', done: { 1: '2027-01-02' } }))
      .rejects.toMatchObject({ code: 'permission-denied' })
    expect((await bingo('bob').get('2027-01_alice'))!.done).toEqual({ 0: '2027-01-02' })
  })
  it('personne ne peut créer d’avance la fiche de l’autre', async () => {
    await expect(bingo('bob').upsert('2027-02_alice', { done: { 0: '2027-02-01' } })).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(bingo('bob').upsert('2027-02', { done: {} })).rejects.toMatchObject({ code: 'permission-denied' })
  })
  it('fait partie de l’export', () => {
    expect(COLLECTIONS).toContain('habitBingos')
  })
})
