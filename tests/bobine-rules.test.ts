// Règles de sécurité de la Bobine, contre l'émulateur Firestore. Lancer avec : npm test
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import { filmId, ratingId } from '../src/modules/bobine/logic'
import type { Film, Rating } from '../src/modules/bobine/types'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
// Projet distinct : les fichiers de test tournent en parallèle et vident leur base.
const PROJECT = 'demo-bobine'
const HID = 'foyer'
const ALICE = 'aliceuid'
const BOB = 'bobuid'
const STRANGER = 'strangeruid'

const apps: FirebaseApp[] = []
let n = 0
function clientAs(uid: string | null): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `b${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  const mockUserToken = uid === 'admin' ? 'owner' : uid ? { sub: uid, user_id: uid } : undefined
  connectFirestoreEmulator(db, HOST, Number(PORT), mockUserToken ? { mockUserToken } : {})
  return db
}

const rating = (ownerId: string | null, patch: object = {}) => ({
  hid: HID, ownerId, visibility: 'household', kind: 'movie', tmdbId: 603, name: 'Matrix', person: 'alex', seen: true, ...patch,
})
const film = (ownerId: string | null, list = ownerId === null ? 'commune' : ownerId === ALICE ? 'alex' : 'antoine') => ({
  hid: HID, ownerId, visibility: 'household', kind: 'movie', tmdbId: 603, name: 'Matrix', list,
})
const filmRef = (as: string, list: 'commune' | 'alex' | 'antoine') => doc(clientAs(as), 'films', filmId(list, 'movie', 603))
const ratingRef = (as: string | null, owner: string) => doc(clientAs(as), 'filmRatings', ratingId('movie', 603, owner))
const denied = { code: 'permission-denied' }

beforeEach(async () => {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  const admin = clientAs('admin')
  await setDoc(doc(admin, 'households', HID), { members: { [ALICE]: 'member', [BOB]: 'member' }, people: { [ALICE]: 'alex', [BOB]: 'antoine' } })
})
afterAll(() => Promise.all(apps.map(deleteApp)))

describe('filmRatings', () => {
  it('je ne crée pas d’avance la fiche de l’autre', async () => {
    await expect(setDoc(ratingRef(ALICE, BOB), rating(ALICE))).rejects.toMatchObject(denied)
    await expect(setDoc(ratingRef(BOB, BOB), rating(BOB, { person: 'antoine' }))).resolves.toBeUndefined()
  })
  it('ni au nom de l’autre, ni en fiche commune, ni sous un identifiant libre', async () => {
    await expect(setDoc(ratingRef(ALICE, ALICE), rating(BOB))).rejects.toMatchObject(denied)
    await expect(setDoc(ratingRef(ALICE, ALICE), rating(null))).rejects.toMatchObject(denied)
    await expect(setDoc(doc(clientAs(ALICE), 'filmRatings', 'movie-603'), rating(ALICE))).rejects.toMatchObject(denied)
  })
  it('l’autre lit la mienne sans pouvoir la modifier ni la supprimer', async () => {
    await expect(setDoc(ratingRef(ALICE, ALICE), rating(ALICE))).resolves.toBeUndefined()
    await expect(getDoc(ratingRef(BOB, ALICE))).resolves.toBeTruthy()
    await expect(setDoc(ratingRef(BOB, ALICE), { stars: 1 }, { merge: true })).rejects.toMatchObject(denied)
    await expect(deleteDoc(ratingRef(BOB, ALICE))).rejects.toMatchObject(denied)
  })
  it('une seconde écriture complète la fiche sans effacer la première', async () => {
    const ratings = makeRepo(clientAs(ALICE))<Rating>('filmRatings', { hid: HID, uid: ALICE })
    const id = ratingId('movie', 603, ALICE)
    await ratings.upsert(id, { kind: 'movie', tmdbId: 603, person: 'alex', seen: true, seenOn: '2027-01-01', stars: 4, ownerId: ALICE })
    await ratings.upsert(id, { review: 'Bien', ownerId: ALICE })
    expect(await ratings.get(id)).toMatchObject({ seen: true, seenOn: '2027-01-01', stars: 4, review: 'Bien' })
  })
  it('je ne signe pas une fiche du nom de l’autre, ni à la création ni après', async () => {
    await expect(setDoc(ratingRef(BOB, BOB), rating(BOB, { person: 'alex' }))).rejects.toMatchObject(denied)
    await setDoc(ratingRef(BOB, BOB), rating(BOB, { person: 'antoine' }))
    await expect(setDoc(ratingRef(BOB, BOB), { person: 'alex' }, { merge: true })).rejects.toMatchObject(denied)
  })
  it('un étranger et un anonyme n’ont aucun accès', async () => {
    await expect(setDoc(ratingRef(STRANGER, STRANGER), rating(STRANGER))).rejects.toMatchObject(denied)
    await expect(setDoc(ratingRef(null, ALICE), rating(ALICE))).rejects.toMatchObject(denied)
  })
})

describe('films', () => {
  it('liste commune : les deux l’alimentent et la modifient', async () => {
    const ref = (as: string) => doc(clientAs(as), 'films', filmId('commune', 'movie', 603))
    await expect(setDoc(ref(ALICE), film(null))).resolves.toBeUndefined()
    await expect(setDoc(ref(BOB), film(null), { merge: true })).resolves.toBeUndefined()
    await expect(deleteDoc(ref(BOB))).resolves.toBeUndefined()
  })
  it('liste perso : lue par l’autre, jamais modifiée par lui', async () => {
    const ref = (as: string) => doc(clientAs(as), 'films', filmId('alex', 'movie', 603))
    await expect(setDoc(ref(ALICE), film(ALICE))).resolves.toBeUndefined()
    await expect(getDoc(ref(BOB))).resolves.toBeTruthy()
    await expect(setDoc(ref(BOB), { name: 'X' }, { merge: true })).rejects.toMatchObject(denied)
    await expect(deleteDoc(ref(BOB))).rejects.toMatchObject(denied)
  })
  it('je n’écris rien dans la liste de l’autre', async () => {
    await expect(setDoc(filmRef(BOB, 'alex'), film(null, 'alex'))).rejects.toMatchObject(denied)
    await expect(setDoc(filmRef(BOB, 'alex'), film(BOB, 'alex'))).rejects.toMatchObject(denied)
    // L'identifiant seul ne suffit pas à réserver la place.
    await expect(setDoc(filmRef(BOB, 'alex'), film(BOB))).rejects.toMatchObject(denied)
    await expect(setDoc(filmRef(BOB, 'alex'), film(null))).rejects.toMatchObject(denied)
    await expect(setDoc(filmRef(ALICE, 'alex'), film(ALICE))).resolves.toBeUndefined()
  })
  it('un document commun ne passe pas dans une liste perso', async () => {
    await setDoc(filmRef(ALICE, 'commune'), film(null))
    await expect(setDoc(filmRef(BOB, 'commune'), { list: 'alex' }, { merge: true })).rejects.toMatchObject(denied)
  })
  it('Bob alimente la liste antoine', async () => {
    await expect(setDoc(filmRef(BOB, 'antoine'), film(BOB))).resolves.toBeUndefined()
  })
  it('une personne saisie « Alex » suivie d’une espace dans la console est reconnue', async () => {
    await setDoc(doc(clientAs('admin'), 'households', HID), { people: { [ALICE]: 'Alex ' } }, { merge: true })
    await expect(setDoc(filmRef(ALICE, 'alex'), film(ALICE))).resolves.toBeUndefined()
    await expect(setDoc(ratingRef(ALICE, ALICE), rating(ALICE))).resolves.toBeUndefined()
  })
  it('deux ajouts du même titre ne font qu’un élément', async () => {
    const add = (uid: string) =>
      makeRepo(clientAs(uid))<Film>('films', { hid: HID, uid }).upsert(filmId('commune', 'movie', 603), { name: 'Matrix', list: 'commune', ownerId: null })
    await Promise.all([add(ALICE), add(ALICE), add(BOB)])
    expect(await makeRepo(clientAs(ALICE))<Film>('films', { hid: HID, uid: ALICE }).list()).toHaveLength(1)
  })
})
