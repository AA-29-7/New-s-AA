// Règles de sécurité des habitudes, contre l'émulateur Firestore. Lancer avec : npm test
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import { COLLECTIONS, type BaseDoc } from '../src/lib/data/types'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
// Projet distinct : les fichiers de test tournent en parallèle et vident leur base.
const PROJECT = 'demo-habits'
const HID = 'foyer'
const ALICE = 'aliceuid'
const BOB = 'bobuid'
const STRANGER = 'strangeruid'
const DATE = '2026-11-12'

const apps: FirebaseApp[] = []
let n = 0
function clientAs(uid: string | null): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `h${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  const mockUserToken = uid === 'admin' ? 'owner' : uid ? { sub: uid, user_id: uid } : undefined
  connectFirestoreEmulator(db, HOST, Number(PORT), mockUserToken ? { mockUserToken } : {})
  return db
}

const habit = (ownerId: string | null) => ({ hid: HID, ownerId, visibility: 'household', type: 'daily', nom: 'X' })
const check = (uid: string, habitId: string, patch: object = {}) => ({
  hid: HID, ownerId: uid, visibility: 'household', habitId, date: DATE, valeur: 1, ...patch,
})
const write = (as: string | null, habitId: string, owner = as ?? ALICE, patch: object = {}, id = `${habitId}_${owner}_${DATE}`) =>
  setDoc(doc(clientAs(as), 'habitChecks', id), check(owner, habitId, patch))
const denied = { code: 'permission-denied' }

beforeEach(async () => {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  const admin = clientAs('admin')
  await setDoc(doc(admin, 'households', HID), { members: { [ALICE]: 'member', [BOB]: 'member' }, people: { [ALICE]: 'alex', [BOB]: 'antoine' } })
  await setDoc(doc(admin, 'habits', 'perso'), habit(ALICE))
  await setDoc(doc(admin, 'habits', 'commune'), habit(null))
})
afterAll(() => Promise.all(apps.map(deleteApp)))

describe('habits', () => {
  it('perso : modifiable par son propriétaire seulement', async () => {
    await expect(setDoc(doc(clientAs(ALICE), 'habits', 'perso'), { nom: 'Y' }, { merge: true })).resolves.toBeUndefined()
    await expect(setDoc(doc(clientAs(BOB), 'habits', 'perso'), { nom: 'Z' }, { merge: true })).rejects.toMatchObject(denied)
  })
  it('commune : modifiable par les deux', async () => {
    await expect(setDoc(doc(clientAs(BOB), 'habits', 'commune'), { nom: 'Z' }, { merge: true })).resolves.toBeUndefined()
  })
  it('jamais supprimée, même par son propriétaire', async () => {
    await expect(deleteDoc(doc(clientAs(ALICE), 'habits', 'perso'))).rejects.toMatchObject(denied)
  })
})

describe('habitChecks', () => {
  it('je coche mon habitude perso et une commune ; l’autre les lit', async () => {
    await expect(write(ALICE, 'perso')).resolves.toBeUndefined()
    await expect(write(BOB, 'commune')).resolves.toBeUndefined()
    await expect(getDoc(doc(clientAs(BOB), 'habitChecks', `perso_${ALICE}_${DATE}`))).resolves.toBeTruthy()
  })
  it('je ne coche pas l’habitude perso de l’autre', async () => {
    await expect(write(BOB, 'perso')).rejects.toMatchObject(denied)
  })
  it('je n’écris pas une coche au nom de l’autre', async () => {
    await expect(write(BOB, 'commune', ALICE)).rejects.toMatchObject(denied)
    await write(ALICE, 'commune')
    await expect(deleteDoc(doc(clientAs(BOB), 'habitChecks', `commune_${ALICE}_${DATE}`))).rejects.toMatchObject(denied)
  })
  it('je supprime la mienne (décocher)', async () => {
    await write(ALICE, 'perso')
    await expect(deleteDoc(doc(clientAs(ALICE), 'habitChecks', `perso_${ALICE}_${DATE}`))).resolves.toBeUndefined()
  })
  it('identifiant, date et habitude sont vérifiés', async () => {
    await expect(write(ALICE, 'perso', ALICE, {}, 'autre')).rejects.toMatchObject(denied)
    await expect(write(ALICE, 'perso', ALICE, { date: 'hier' }, `perso_${ALICE}_hier`)).rejects.toMatchObject(denied)
    await expect(write(ALICE, 'inconnue')).rejects.toMatchObject(denied)
  })
  it('un étranger et un anonyme n’ont aucun accès', async () => {
    await expect(write(STRANGER, 'commune')).rejects.toMatchObject(denied)
    await expect(write(null, 'commune')).rejects.toMatchObject(denied)
  })
  it('cocher deux fois ne crée pas de doublon', async () => {
    const checks = makeRepo(clientAs(ALICE))<BaseDoc & { habitId: string; date: string; valeur: number }>('habitChecks', { hid: HID, uid: ALICE })
    const data = { habitId: 'perso', date: DATE, valeur: 1 }
    await checks.upsert(`perso_${ALICE}_${DATE}`, data)
    await checks.upsert(`perso_${ALICE}_${DATE}`, data)
    expect(await checks.list()).toHaveLength(1)
  })
})

describe('export', () => {
  it('habits et habitChecks font partie des collections exportées', () => {
    expect(COLLECTIONS).toEqual(expect.arrayContaining(['habits', 'habitChecks']))
  })
})
