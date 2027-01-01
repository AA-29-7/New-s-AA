// Règles de « Mes finances » : réservé à la personne « antoine » du foyer. Chiffres fictifs.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, query, setDoc, updateDoc, where,
  type Firestore,
} from 'firebase/firestore'
import { makeRepo } from '../src/lib/data/repo-core'
import type { BaseDoc } from '../src/lib/data/types'
import type { FinanceDoc, Plan } from '../src/modules/finances/types'
import { financeWrites } from '../src/modules/finances/writes'
import { creerCle, sceller } from '../src/modules/finances/crypto'

const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':')
const PROJECT = 'demo-finances'
const HID = 'foyer'
const ANTOINE = 'antoine-uid'
const ALEX = 'alex-uid'
const VIEWER = 'viewer-uid'
const STRANGER = 'stranger-uid'
const OTHERS = [ALEX, VIEWER, STRANGER, null]
const ID = `${ANTOINE}_reglages`
const denied = { code: 'permission-denied' }

const apps: FirebaseApp[] = []
let n = 0
function clientAs(uid: string | null): Firestore {
  const app = initializeApp({ projectId: PROJECT }, `f${n++}`)
  apps.push(app)
  const db = getFirestore(app)
  const mockUserToken = uid === 'admin' ? 'owner' : uid ? { sub: uid, user_id: uid } : undefined
  connectFirestoreEmulator(db, HOST, Number(PORT), mockUserToken ? { mockUserToken } : {})
  return db
}

interface Doc extends BaseDoc { revenu?: number; faites?: string[] }
const repoAs = (uid: string | null) => makeRepo(clientAs(uid))<Doc>('financeDocs', { hid: HID, uid: uid ?? 'anonyme' })
const mine = { visibility: 'private' as const, ownerId: ANTOINE }
const valid = { hid: HID, ...mine, revenu: 2000 }

async function household(name: string) {
  await setDoc(doc(clientAs('admin'), 'households', HID), {
    members: { [ANTOINE]: 'member', [ALEX]: 'member', [VIEWER]: 'viewer' },
    people: { [ANTOINE]: name, [ALEX]: 'alex', [VIEWER]: 'antoine', [STRANGER]: 'antoine' },
  })
}
const seed = () => setDoc(doc(clientAs('admin'), 'financeDocs', ID), valid)

beforeEach(async () => {
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
  await household('antoine')
})
afterAll(() => Promise.all(apps.map(deleteApp)))

describe.each(['antoine', '  Antoine  '])('le compte « %s »', (name) => {
  beforeEach(() => household(name))

  it('crée, lit, liste, modifie et supprime ses documents', async () => {
    const repo = repoAs(ANTOINE)
    await repo.upsert(ID, { ...mine, revenu: 2000 })
    await repo.arrayToggle(`${ANTOINE}_suivi`, 'faites', 'a1', true, mine)
    expect((await repo.get(ID))!.revenu).toBe(2000)
    expect((await repo.list()).map((d) => d.id).sort()).toEqual([ID, `${ANTOINE}_suivi`])
    await repo.upsert(ID, { ...mine, revenu: 2100 })
    await repo.arrayToggle(`${ANTOINE}_suivi`, 'faites', 'a1', false, mine)
    expect((await repo.get(ID))!.revenu).toBe(2100)
    await repo.remove(ID)
    expect((await repo.list()).map((d) => d.id)).toEqual([`${ANTOINE}_suivi`])
  })
})

describe.each(OTHERS)('%s est refusé', (uid) => {
  it('en lecture, y compris d’un document inexistant', async () => {
    await seed()
    const db = clientAs(uid)
    await expect(getDoc(doc(db, 'financeDocs', ID))).rejects.toMatchObject(denied)
    await expect(getDoc(doc(db, 'financeDocs', 'absent'))).rejects.toMatchObject(denied)
    if (uid) await expect(getDoc(doc(db, 'financeDocs', `${uid}_reglages`))).rejects.toMatchObject(denied)
  })

  it('en liste', async () => {
    await seed()
    const col = collection(clientAs(uid), 'financeDocs')
    await expect(getDocs(query(col, where('hid', '==', HID), where('visibility', '==', 'household')))).rejects.toMatchObject(denied)
    await expect(getDocs(query(col, where('hid', '==', HID), where('ownerId', '==', uid ?? ANTOINE)))).rejects.toMatchObject(denied)
    await expect(getDocs(query(col, where('hid', '==', HID), where('ownerId', '==', ANTOINE)))).rejects.toMatchObject(denied)
  })

  it('en création, même à son propre nom', async () => {
    const db = clientAs(uid)
    const own = { hid: HID, visibility: 'private', ownerId: uid }
    await expect(setDoc(doc(db, 'financeDocs', `${uid}_reglages`), own)).rejects.toMatchObject(denied)
    await expect(setDoc(doc(db, 'financeDocs', ID), valid)).rejects.toMatchObject(denied)
  })

  it('en modification et en suppression', async () => {
    await seed()
    const ref = doc(clientAs(uid), 'financeDocs', ID)
    await expect(updateDoc(ref, { revenu: 1 })).rejects.toMatchObject(denied)
    await expect(deleteDoc(ref)).rejects.toMatchObject(denied)
  })
})

describe('forme imposée', () => {
  it.each([
    ['partagé', ID, { visibility: 'household' }],
    ['commun', ID, { ownerId: null, visibility: 'household' }],
    ['commun privé', ID, { ownerId: null }],
    ['au nom d’un autre', ID, { ownerId: ALEX }],
    ['sous l’identifiant d’un autre', `${ALEX}_reglages`, {}],
    ['sans son identifiant en tête', 'reglages', {}],
    ['dans un autre foyer', ID, { hid: 'autre' }],
  ])('un document %s est refusé à la création', async (_label, id, patch) => {
    await expect(setDoc(doc(clientAs(ANTOINE), 'financeDocs', id), { ...valid, ...patch })).rejects.toMatchObject(denied)
  })

  it('ne peut pas devenir partagé ensuite', async () => {
    await seed()
    await expect(updateDoc(doc(clientAs(ANTOINE), 'financeDocs', ID), { visibility: 'household' })).rejects.toMatchObject(denied)
  })
})

describe('écritures du module', () => {
  const fictif: Plan = {
    version: 1,
    etapes: [{ id: 'a1', echeance: 'En janvier', titre: 'Fictive', details: [], liens: [] }],
    repartition: { matelasIncomplet: [], matelasPlein: [] },
    comptes: { date: '2000-01-01', groupes: [] },
    reperes: [{ question: 'q', reponse: 'r' }],
    explications: [],
  }
  const device = () => {
    const repo = makeRepo(clientAs(ANTOINE))<FinanceDoc>('financeDocs', { hid: HID, uid: ANTOINE })
    return { repo, writes: financeWrites(repo, ANTOINE) }
  }

  it('deux appareils ne s’écrasent pas, tout reste privé', async () => {
    const tel = device()
    const ordi = device()
    await tel.writes.setMontant('revenu', 2000)
    await ordi.writes.setMontant('part', 10)
    await ordi.writes.setChoix('vivre')
    await tel.writes.setEtape('a1', true)
    await ordi.writes.setEtape('a2', true)
    await tel.writes.setMois('2030-01', true)
    expect(await tel.repo.get(ID)).toMatchObject({ revenu: 2000, part: 10, choix: 'vivre', visibility: 'private', ownerId: ANTOINE })
    const suivi = await ordi.repo.get(`${ANTOINE}_suivi`)
    expect(suivi).toMatchObject({ faites: ['a1', 'a2'], mois: ['2030-01'], visibility: 'private', ownerId: ANTOINE })
    await tel.writes.setMontant('revenu', null)
    expect(await tel.repo.get(ID)).toMatchObject({ revenu: null, part: 10 })
  })

  it('l’import remplace le plan sans toucher aux étapes cochées', async () => {
    const { repo, writes } = device()
    await writes.setEtape('a1', true)
    await writes.importer(fictif)
    const suivant = { ...fictif, etapes: [...fictif.etapes, { ...fictif.etapes[0], id: 'a2' }], reperes: [] }
    await writes.importer(suivant)
    expect(await repo.get(`${ANTOINE}_plan`)).toMatchObject(suivant)
    expect((await repo.get(`${ANTOINE}_plan`))!.reperes).toEqual([])
    expect((await repo.get(`${ANTOINE}_suivi`))!.faites).toEqual(['a1'])
  })
})

describe('import automatique', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fin-'))
  const importer = (contenu: string) => {
    const chemin = join(dir, 'releve.enc.json')
    writeFileSync(chemin, contenu)
    const r = spawnSync(process.execPath, ['scripts/import-finances.mjs', chemin], {
      env: { PATH: process.env.PATH!, FIREBASE_PROJECT: PROJECT, HID, FIRESTORE_EMULATOR_HOST: `${HOST}:${PORT}` },
      encoding: 'utf8',
    })
    return { code: r.status, sortie: (r.stdout + r.stderr).trim() }
  }
  const releveId = `${ANTOINE}_releve`

  it('écrit un relevé privé qu’Antoine lit et qu’Alex ne peut pas lire', async () => {
    await household('  Antoine ')
    const { publique } = await creerCle('phrase fictive de test')
    const enveloppe = await sceller('{}', publique, '2000-01-02T00:00:00.000Z')
    expect(importer(JSON.stringify(enveloppe))).toEqual({ code: 0, sortie: 'Relevé importé' })
    const lu = (await repoAs(ANTOINE).list()).find((d) => d.id === releveId)
    expect(lu).toMatchObject({ hid: HID, ownerId: ANTOINE, visibility: 'private', enveloppe })
    await expect(getDoc(doc(clientAs(ALEX), 'financeDocs', releveId))).rejects.toMatchObject(denied)
  })

  it('une enveloppe plus ancienne n’écrase pas la récente', async () => {
    const { publique } = await creerCle('phrase fictive de test')
    const recente = await sceller('{}', publique, '2000-01-05T00:00:00.000Z')
    const vieille = await sceller('{}', publique, '2000-01-01T00:00:00.000Z')
    expect(importer(JSON.stringify(recente)).code).toBe(0)
    expect(importer(JSON.stringify(vieille))).toEqual({ code: 0, sortie: 'Enveloppe plus ancienne : ignorée.' })
    expect((await repoAs(ANTOINE).get(releveId))).toMatchObject({ enveloppe: recente })
  })

  it('refuse une enveloppe datée dans le futur', async () => {
    const { publique } = await creerCle('phrase fictive de test')
    expect(importer(JSON.stringify(await sceller('{}', publique, '2999-01-01T00:00:00.000Z'))).code).toBe(1)
  })

  it('la clé est refusée à Alex, en lecture comme en écriture', async () => {
    const cle = await creerCle('phrase fictive de test')
    const repo = makeRepo(clientAs(ANTOINE))<FinanceDoc>('financeDocs', { hid: HID, uid: ANTOINE })
    await financeWrites(repo, ANTOINE).setCle(cle)
    expect(await repo.get(`${ANTOINE}_cle`)).toMatchObject({ cle, visibility: 'private' })
    const ref = doc(clientAs(ALEX), 'financeDocs', `${ANTOINE}_cle`)
    await expect(getDoc(ref)).rejects.toMatchObject(denied)
    await expect(setDoc(ref, { hid: HID, ownerId: ALEX, visibility: 'private', cle })).rejects.toMatchObject(denied)
  })
})
