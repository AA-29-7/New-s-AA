// Tests de la couche data contre l'émulateur Firestore (règles de firestore.rules incluses).
// Lancer avec : npm test
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import {
  addDoc, collection, connectFirestoreEmulator, deleteDoc, disableNetwork, doc, enableNetwork, getDoc, getDocs, limit,
  getFirestore, query, setDoc, where, type Firestore,
} from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import type { BaseDoc } from '../src/lib/data/types'
import type { JournalDoc } from '../src/modules/journal/types'
import { journalWrites } from '../src/modules/journal/writes'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
const PROJECT = 'demo-test'
const HID = 'foyer'
const ALICE = 'alice-uid'
const BOB = 'bob-uid'
const VIEWER = 'viewer-uid'
const STRANGER = 'stranger-uid'

const apps: FirebaseApp[] = []
let n = 0

/** Client Firestore authentifié comme `uid` ; 'admin' contourne les règles (préparation des données). */
function clientAs(uid: string | 'admin' | null): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `t${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  const mockUserToken = uid === 'admin' ? 'owner' : uid ? { sub: uid, user_id: uid } : undefined
  connectFirestoreEmulator(db, HOST, Number(PORT), mockUserToken ? { mockUserToken } : {})
  return db
}

interface Habit extends BaseDoc { name: string }
const habitsOf = (uid: string, hid = HID) => makeRepo(clientAs(uid))<Habit>('habits', { hid, uid })

async function reset() {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  const admin = clientAs('admin')
  await setDoc(doc(admin, 'households', HID), {
    members: { [ALICE]: 'member', [BOB]: 'member', [VIEWER]: 'viewer' },
    people: { [ALICE]: 'alex', [BOB]: 'antoine' },
  })
  await setDoc(doc(admin, 'households', 'autre'), { members: { [STRANGER]: 'member' } })
}

beforeEach(reset)
afterAll(() => Promise.all(apps.map(deleteApp)))

describe('foyer', () => {
  it('un membre lit le foyer', async () => {
    await expect(getDoc(doc(clientAs(ALICE), 'households', HID))).resolves.toBeTruthy()
  })
  it.each([[VIEWER], [STRANGER], [null]])('%s ne lit pas le foyer', async (uid) => {
    await expect(getDoc(doc(clientAs(uid), 'households', HID))).rejects.toMatchObject({ code: 'permission-denied' })
  })
  it('personne ne peut écrire dans households', async () => {
    await expect(setDoc(doc(clientAs(ALICE), 'households', HID), { members: { [ALICE]: 'member' } }))
      .rejects.toMatchObject({ code: 'permission-denied' })
  })
})

describe('repo : visibilité', () => {
  it('un document partagé est vu par les deux membres', async () => {
    const id = await habitsOf(ALICE).create({ name: 'Sport', visibility: 'household' })
    const seenByBob = await habitsOf(BOB).list()
    expect(seenByBob.map((d) => d.id)).toEqual([id])
    expect(seenByBob[0]).toMatchObject({ hid: HID, ownerId: ALICE, visibility: 'household', name: 'Sport' })
  })

  it('un document privé n\'est vu que par son propriétaire', async () => {
    const id = await habitsOf(ALICE).create({ name: 'Secret', visibility: 'private' })
    expect((await habitsOf(ALICE).list()).map((d) => d.id)).toEqual([id])
    expect(await habitsOf(BOB).list()).toEqual([])
    await expect(habitsOf(BOB).get(id)).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('list fusionne partagés et privés sans doublon', async () => {
    const a = await habitsOf(ALICE).create({ name: 'A', visibility: 'household' })
    const b = await habitsOf(ALICE).create({ name: 'B', visibility: 'private' })
    await habitsOf(BOB).create({ name: 'C', visibility: 'private' })
    expect((await habitsOf(ALICE).list()).map((d) => d.id).sort()).toEqual([a, b].sort())
  })

  it('un document commun (ownerId null) est partagé', async () => {
    const id = await habitsOf(ALICE).create({ name: 'Commun', ownerId: null, visibility: 'household' })
    expect((await habitsOf(BOB).list()).map((d) => d.id)).toEqual([id])
  })

  it('subscribe notifie la liste fusionnée', async () => {
    await habitsOf(ALICE).create({ name: 'S', visibility: 'household' })
    const seen = await new Promise<string[]>((resolve) => {
      const unsub = habitsOf(BOB).subscribe((docs) => { if (docs.length) { unsub(); resolve(docs.map((d) => d.name)) } })
    })
    expect(seen).toEqual(['S'])
  })
})

describe('repo : écriture', () => {
  it('create pose hid, ownerId et visibility', async () => {
    const id = await habitsOf(ALICE).create({ name: 'X' })
    expect(await habitsOf(ALICE).get(id)).toMatchObject({ hid: HID, ownerId: ALICE, visibility: 'household' })
  })

  it('update ne modifie ni ownerId ni visibility', async () => {
    const r = habitsOf(ALICE)
    const id = await r.create({ name: 'X', visibility: 'private' })
    await r.update(id, { name: 'Y', ownerId: BOB, visibility: 'household' })
    expect(await r.get(id)).toMatchObject({ name: 'Y', ownerId: ALICE, visibility: 'private' })
  })

  it('un membre lit mais ne modifie ni ne supprime le document partagé de l\'autre', async () => {
    const id = await habitsOf(ALICE).create({ name: 'X', visibility: 'household' })
    expect((await habitsOf(BOB).get(id))?.name).toBe('X')
    await expect(habitsOf(BOB).update(id, { name: 'Z' })).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(habitsOf(BOB).remove(id)).rejects.toMatchObject({ code: 'permission-denied' })
    expect((await habitsOf(ALICE).get(id))?.name).toBe('X')
  })

  it('les deux membres modifient et suppriment un document commun (ownerId null)', async () => {
    // Sur les quêtes : les habitudes, elles, ne se suppriment jamais (tests/habit-rules.test.ts).
    const questsOf = (uid: string) => makeRepo(clientAs(uid))<Habit>('quests', { hid: HID, uid })
    const id = await questsOf(ALICE).create({ name: 'X', ownerId: null, visibility: 'household' })
    await questsOf(BOB).update(id, { name: 'Z' })
    expect((await questsOf(ALICE).get(id))?.name).toBe('Z')
    await questsOf(BOB).remove(id)
    expect(await questsOf(ALICE).get(id)).toBeNull()
  })

  it('on ne modifie ni ne supprime le document privé de l\'autre', async () => {
    const id = await habitsOf(ALICE).create({ name: 'X', visibility: 'private' })
    await expect(habitsOf(BOB).update(id, { name: 'Z' })).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(habitsOf(BOB).remove(id)).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('on ne peut pas changer visibility ou ownerId en direct', async () => {
    const id = await habitsOf(ALICE).create({ name: 'X', visibility: 'household' })
    const ref = doc(clientAs(ALICE), 'habits', id)
    await expect(setDoc(ref, { visibility: 'private' }, { merge: true })).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(setDoc(ref, { ownerId: BOB }, { merge: true })).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(setDoc(ref, { hid: 'autre' }, { merge: true })).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('on ne peut pas créer au nom d\'un autre', async () => {
    await expect(addDoc(collection(clientAs(ALICE), 'habits'), { hid: HID, ownerId: BOB, visibility: 'household', name: 'X' }))
      .rejects.toMatchObject({ code: 'permission-denied' })
  })
})

describe('journal', () => {
  const entry = (uid: string, visibility: string, ownerId: string | null = uid) =>
    addDoc(collection(clientAs(uid), 'journalEntries'), { hid: HID, ownerId, visibility, text: 't' })

  it('création privée acceptée', async () => { await expect(entry(ALICE, 'private')).resolves.toBeTruthy() })
  it('création partagée refusée', async () => { await expect(entry(ALICE, 'household')).rejects.toMatchObject({ code: 'permission-denied' }) })
  it('création commune (ownerId null) refusée', async () => { await expect(entry(ALICE, 'private', null)).rejects.toMatchObject({ code: 'permission-denied' }) })
  it('l\'autre membre ne lit pas le journal', async () => {
    await entry(ALICE, 'private')
    const q = query(collection(clientAs(BOB), 'journalEntries'), where('hid', '==', HID), where('ownerId', '==', BOB))
    expect((await getDocs(q)).size).toBe(0)
    await expect(getDocs(query(collection(clientAs(BOB), 'journalEntries'), where('hid', '==', HID))))
      .rejects.toMatchObject({ code: 'permission-denied' })
  })
})

describe('isolation', () => {
  it('une liste sans filtre est refusée', async () => {
    await habitsOf(ALICE).create({ name: 'X', visibility: 'household' })
    await expect(getDocs(collection(clientAs(ALICE), 'habits'))).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('un autre foyer ne voit rien et ne peut rien écrire dans le nôtre', async () => {
    await habitsOf(ALICE).create({ name: 'X', visibility: 'household' })
    await expect(habitsOf(STRANGER, HID).list()).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(habitsOf(STRANGER, HID).create({ name: 'Y' })).rejects.toMatchObject({ code: 'permission-denied' })
    expect(await habitsOf(STRANGER, 'autre').list()).toEqual([])
  })

  it('un viewer n\'a aucun accès (rôle pas encore activé)', async () => {
    await habitsOf(ALICE).create({ name: 'X', visibility: 'household' })
    await expect(habitsOf(VIEWER).list()).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(habitsOf(VIEWER).create({ name: 'Y' })).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('un utilisateur non connecté n\'a aucun accès', async () => {
    await expect(getDocs(query(collection(clientAs(null), 'habits'), where('hid', '==', HID), where('visibility', '==', 'household'))))
      .rejects.toMatchObject({ code: 'permission-denied' })
    await expect(deleteDoc(doc(clientAs(null), 'habits', 'x'))).rejects.toMatchObject({ code: 'permission-denied' })
  })
})

interface Doc extends BaseDoc { checks?: string[]; label?: string; days?: number[]; m?: Record<string, string[]> }
const col = <T extends BaseDoc = Doc>(uid: string, name: Parameters<ReturnType<typeof makeRepo>>[0]) =>
  makeRepo(clientAs(uid))<T>(name, { hid: HID, uid })

describe('repo : upsert et arrayToggle', () => {
  it('upsert crée à identifiant choisi et complète sans écraser', async () => {
    const r = col(ALICE, 'habitCategories')
    await r.upsert('bien', { label: 'Bien-être', ownerId: null })
    await r.upsert('bien', { label: 'Bien-être 2', ownerId: null })
    expect(await r.get('bien')).toMatchObject({ id: 'bien', label: 'Bien-être 2', ownerId: null, hid: HID })
    expect((await col(BOB, 'habitCategories').list()).map((d) => d.id)).toEqual(['bien'])
  })

  it('arrayToggle ajoute et retire une date, sans doublon', async () => {
    const r = col(ALICE, 'habitLogs')
    await r.arrayToggle('h1_alex', 'checks', '2026-11-13', true)
    await r.arrayToggle('h1_alex', 'checks', '2026-11-13', true)
    await r.arrayToggle('h1_alex', 'checks', '2026-11-12', true)
    expect(((await r.get('h1_alex'))?.checks ?? []).sort()).toEqual(['2026-11-12', '2026-11-13'])
    await r.arrayToggle('h1_alex', 'checks', '2026-11-13', false)
    expect((await r.get('h1_alex'))?.checks).toEqual(['2026-11-12'])
    expect(await r.get('h1_alex')).toMatchObject({ ownerId: ALICE, visibility: 'household' })
  })

  it('on ne coche pas dans les coches de l\'autre', async () => {
    await col(ALICE, 'habitLogs').arrayToggle('h1_alex', 'checks', '2026-11-13', true)
    await expect(col(BOB, 'habitLogs').arrayToggle('h1_alex', 'checks', '2026-11-14', true)).rejects.toMatchObject({ code: 'permission-denied' })
    expect((await col(BOB, 'habitLogs').get('h1_alex'))?.checks).toEqual(['2026-11-13'])
  })

  it('deux personnes écrivent chacune leur champ d\'un document commun', async () => {
    await col(ALICE, 'quests').upsert('2026-11', { m: { alex: ['1', '2'] }, ownerId: null })
    await col(BOB, 'quests').upsert('2026-11', { m: { antoine: ['3'] }, ownerId: null })
    expect((await col(ALICE, 'quests').get('2026-11'))?.m).toEqual({ alex: ['1', '2'], antoine: ['3'] })
  })

  it('un membre ne crée pas dans une collection inconnue', async () => {
    await expect(setDoc(doc(clientAs(ALICE), 'nimporte', 'x'), { hid: HID, ownerId: ALICE, visibility: 'household' }))
      .rejects.toMatchObject({ code: 'permission-denied' })
  })
})

describe('collections du Carnet et préférences', () => {
  it.each(['trips', 'tripExpenses', 'tripNotes', 'tripPhotos', 'tripPreps', 'habitGoals'] as const)('%s : document commun partagé', async (name) => {
    await col(ALICE, name).create({ label: 'x', ownerId: null })
    expect(await col(BOB, name).list()).toHaveLength(1)
  })

  it('userPrefs : créé privé par la personne, invisible pour l\'autre', async () => {
    await col(ALICE, 'userPrefs').create({ label: 'x', visibility: 'private' })
    expect(await col(ALICE, 'userPrefs').list()).toHaveLength(1)
    expect(await col(BOB, 'userPrefs').list()).toEqual([])
  })

  it('userPrefs : partagé ou commun refusé', async () => {
    await expect(col(ALICE, 'userPrefs').create({ label: 'x', visibility: 'household' })).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(col(ALICE, 'userPrefs').create({ label: 'x', visibility: 'private', ownerId: null })).rejects.toMatchObject({ code: 'permission-denied' })
  })
})

describe('coches et semis', () => {
  it('l\'identifiant d\'un document de coches doit se terminer par la personne qui écrit', async () => {
    await expect(col(ALICE, 'habitLogs').arrayToggle('h1_antoine', 'checks', '2026-11-13', true)).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(col(ALICE, 'habitLogs').arrayToggle('h1_alex', 'checks', '2026-11-13', true)).resolves.toBeUndefined()
  })

  it('createIfMissing ne remplace jamais un document existant', async () => {
    const r = col(ALICE, 'habitCategories')
    await r.createIfMissing('bien', { label: 'Démo', ownerId: null })
    await col(BOB, 'habitCategories').update('bien', { label: 'Modifié' })
    await col(ALICE, 'habitCategories').createIfMissing('bien', { label: 'Démo', ownerId: null })
    expect((await r.get('bien'))?.label).toBe('Modifié')
  })

  it('existsOnServer reflète la présence du document', async () => {
    const r = col(ALICE, 'quests')
    expect(await r.existsOnServer('2026-11')).toBe(false)
    await r.createIfMissing('2026-11', { ownerId: null })
    expect(await r.existsOnServer('2026-11')).toBe(true)
  })
})

describe('voyages', () => {
  const tripsOf = (uid: string) => makeRepo(clientAs(uid))<BaseDoc & { name: string }>('trips', { hid: HID, uid })

  it('l’autre membre ne supprime ni ne modifie un voyage perso', async () => {
    await tripsOf(ALICE).upsert('perso', { name: 'Solo', ownerId: ALICE })
    await expect(tripsOf(BOB).remove('perso')).rejects.toThrow()
    await expect(tripsOf(BOB).upsert('perso', { name: 'Autre', ownerId: ALICE })).rejects.toThrow()
    await tripsOf(ALICE).remove('perso')
  })

  it('listEq ne renvoie que les documents du champ demandé', async () => {
    const photos = makeRepo(clientAs(ALICE))<BaseDoc & { tripId: string }>('tripPhotos', { hid: HID, uid: ALICE })
    await photos.upsert('a', { tripId: 't1', ownerId: null })
    await photos.upsert('b', { tripId: 't2', ownerId: null })
    expect((await photos.listEq({ tripId: 't1' })).map((d) => d.id)).toEqual(['a'])
  })

  it('edit ne recrée pas un voyage supprimé par l’autre', async () => {
    await tripsOf(ALICE).upsert('parti', { name: 'Parti', ownerId: null })
    await tripsOf(BOB).remove('parti')
    await expect(tripsOf(ALICE).edit('parti', { name: 'Revenu' })).rejects.toThrow()
    expect(await tripsOf(ALICE).get('parti')).toBeNull()
  })

  it('edit fusionne les champs imbriqués sans écraser les voisins', async () => {
    const preps = makeRepo(clientAs(ALICE))<BaseDoc & { steps: Record<string, Record<string, number>> }>('tripPreps', { hid: HID, uid: ALICE })
    await preps.upsert('p', { steps: { a: { n: 1 }, b: { n: 2 } }, ownerId: null })
    await preps.edit('p', { steps: { a: { n: 3 } } })
    expect((await preps.get('p'))?.steps).toEqual({ a: { n: 3 }, b: { n: 2 } })
  })

  it('les deux membres gèrent un voyage commun', async () => {
    await tripsOf(ALICE).upsert('commun', { name: 'Ensemble', ownerId: null })
    await tripsOf(BOB).upsert('commun', { name: 'Ensemble 2', ownerId: null })
    await tripsOf(BOB).remove('commun')
  })
})

describe('menu', () => {
  interface Item extends BaseDoc { name: string }
  it.each(['menuRecipes', 'menuMeals', 'menuShopping', 'menuIdeas', 'menuSettings'] as const)(
    '%s : document commun, modifiable et supprimable par les deux',
    async (col) => {
      const of = (uid: string, hid = HID) => makeRepo(clientAs(uid))<Item>(col, { hid, uid })
      await of(ALICE).upsert(`x_${col}`, { name: 'a', ownerId: null })
      await of(BOB).update(`x_${col}`, { name: 'b' })
      expect((await of(ALICE).list()).map((d) => d.name)).toEqual(['b'])
      await expect(of(STRANGER).get(`x_${col}`)).rejects.toMatchObject({ code: 'permission-denied' })
      await of(BOB).remove(`x_${col}`)
      expect(await of(ALICE).list()).toEqual([])
    },
  )
})

describe('journal', () => {
  const journalOf = (uid: string) => makeRepo(clientAs(uid))<JournalDoc>('journalEntries', { hid: HID, uid })

  it('humeur et texte écrits séparément sont gardés tous les deux, en privé', async () => {
    const w = journalWrites(journalOf(ALICE), ALICE)
    await w.toggleMood('2026-12-29', 'serein', true)
    await w.setText('2026-12-29', 'proud', 'osé dire non')
    await w.setStars('2026-12-29', 3)
    await w.toggleMood('2026-12-29', 'fier', true)
    expect(await journalOf(ALICE).get(`${ALICE}_2026-12-29`)).toMatchObject({
      date: '2026-12-29', moods: ['serein', 'fier'], proud: 'osé dire non', stars: 3, visibility: 'private', ownerId: ALICE,
    })
  })
  it('l’autre ne voit ni la page ni les humeurs', async () => {
    const w = journalWrites(journalOf(ALICE), ALICE)
    await w.setText('2026-12-29', 'story', 'secret')
    await w.saveMood('m1', { emoji: '🌿', label: 'zen', color: 'sage' })
    expect(await journalOf(BOB).list()).toEqual([])
    await expect(journalOf(BOB).get(`${ALICE}_2026-12-29`)).rejects.toMatchObject({ code: 'permission-denied' })
    await expect(journalOf(BOB).get(`${ALICE}_humeurs`)).rejects.toMatchObject({ code: 'permission-denied' })
  })
  it('retirer une humeur la masque sans toucher aux autres', async () => {
    const w = journalWrites(journalOf(ALICE), ALICE)
    await w.saveMood('m1', { emoji: '🌿', label: 'zen', color: 'sage' })
    await w.saveMood('m2', { emoji: '🔥', label: 'à fond', color: 'coral' })
    await w.hideMood('m1')
    expect((await journalOf(ALICE).get(`${ALICE}_humeurs`))?.custom).toMatchObject({
      m1: { label: 'zen', hidden: true }, m2: { label: 'à fond' },
    })
  })
})

describe('réponse du cache ou du serveur', () => {
  it('subscribe le dit quand on le demande', async () => {
    const db = clientAs(ALICE)
    const seen: (boolean | undefined)[] = []
    const stop = makeRepo(db)<JournalDoc>('journalEntries', { hid: HID, uid: ALICE })
      .subscribe((_docs, fromCache) => seen.push(fromCache), [], undefined, true)
    await expect.poll(() => seen.at(-1)).toBe(false)
    await disableNetwork(db)
    await expect.poll(() => seen.at(-1)).toBe(true)
    await enableNetwork(db)
    await expect.poll(() => seen.at(-1)).toBe(false)
    stop()
  })
})

describe('une seule photo par voyage (récap)', () => {
  it('la requête bornée est permise et ne télécharge qu’un document', async () => {
    const photos = makeRepo(clientAs(ALICE))<BaseDoc & { tripId: string }>('tripPhotos', { hid: HID, uid: ALICE })
    for (const id of ['p1', 'p2', 'p3']) await photos.upsert(id, { tripId: 'rome', ownerId: null })
    const got = await new Promise<string[]>((resolve, reject) => {
      const stop = photos.subscribe(
        (docs, fromCache) => {
          if (fromCache) return
          resolve(docs.map((d) => d.id))
          stop()
        },
        [where('tripId', '==', 'rome'), limit(1)],
        reject,
        true,
      )
    })
    expect(got).toEqual(['p1'])
  })
})
