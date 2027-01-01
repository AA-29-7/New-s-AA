// Tous les chiffres et textes de ce fichier sont fictifs.
import { describe, expect, it, vi } from 'vitest'
import {
  apportRestant, effortMensuel, endettement, immobilier, mensualite, objectifMatelas, prixMaximum, projection,
  repartir, revenuPassif, serieMois, sommeMensuelle, validerPlan, TAUX_ACTIONS,
} from '../../src/modules/finances/logic'
import { modulesFor, PINNED_MODULES } from '../../src/app/modules'

// Le registre des modules est importé sans vraie base.
vi.mock('../../src/lib/data/firebase', () => ({ db: {}, auth: {} }))

const parts = (actions: number) => [
  { nom: 'L', ou: 'x', part: 1 - actions, type: 'livret' as const },
  { nom: 'A', ou: 'y', part: actions, type: 'actions' as const },
]
const repartition = { matelasIncomplet: parts(0.5), matelasPlein: parts(0.6) }
const r = { revenu: 2000, part: 10, livrets: 5000, actions: 1000, depenses: 1000, loyer: 500, prix: 100000, apport: 20000, loyerPercu: 450 }

describe('épargne', () => {
  it('somme du mois et objectif du matelas', () => {
    expect(sommeMensuelle(2000, 10)).toBe(200)
    expect(objectifMatelas(1000)).toBe(6000)
  })
  it('répartit la somme selon les parts', () => {
    expect(repartir(200, parts(0.6)).map((l) => Math.round(l.montant))).toEqual([80, 120])
  })
  it('patrimoine à 10 et 25 ans', () => {
    const at = (m: number) => TAUX_ACTIONS.map((t) => Math.round(projection({ somme: 200, livrets: 5000, actions: 1000, depenses: 1000, repartition }, t)[m]))
    expect(at(120)).toEqual([34757, 36778, 39056])
    expect(at(300)).toEqual([94458, 112570, 137898])
    expect(at(0)).toEqual([6000, 6000, 6000])
  })
  it('revenu passif : 4 % par an', () => expect(revenuPassif(100000)).toBe(4000))
})

describe('immobilier', () => {
  const m = mensualite(100000, 20000)
  it('mensualité, nulle si l’apport couvre tout', () => {
    expect(Math.round(m)).toBe(490)
    expect(mensualite(1000, 5000)).toBe(0)
  })
  it('endettement', () => {
    expect((endettement('louer', { ...r, mensualite: m }) * 100).toFixed(1)).toBe('42.8')
    expect((endettement('vivre', { ...r, mensualite: m }) * 100).toFixed(1)).toBe('24.5')
  })
  it('effort mensuel', () => {
    expect(Math.round(effortMensuel('louer', { ...r, mensualite: m }))).toBe(152)
    expect(effortMensuel('vivre', { ...r, mensualite: m })).toBeCloseTo(m - 500, 6)
  })
  it('prix maximum, jamais négatif', () => {
    expect(Math.round(prixMaximum('louer', r))).toBe(70120)
    expect(Math.round(prixMaximum('vivre', r))).toBe(134943)
    expect(prixMaximum('louer', { ...r, loyer: 5000 })).toBe(0)
  })
  it('apport restant à réunir', () => {
    expect(apportRestant(20000, 5000, 6000)).toBe(20000)
    expect(apportRestant(20000, 16000, 6000)).toBe(10000)
    expect(apportRestant(1000, 16000, 6000)).toBe(0)
  })
  it('ne calcule rien à partir d’un montant non saisi', () => {
    expect(immobilier('louer', {})).toEqual({ mensualite: null, endettement: null, effort: null, prixMax: null, apportRestant: null })
    const sansLoyer = immobilier('vivre', { ...r, loyer: null })
    expect(sansLoyer.effort).toBeNull()
    expect(Math.round(sansLoyer.prixMax!)).toBe(134943)
    expect(immobilier('louer', { ...r, loyerPercu: undefined }).endettement).toBeNull()
    expect(immobilier('vivre', { ...r, revenu: 0 }).endettement).toBeNull()
  })
})

describe('série de mois validés', () => {
  it('compte les mois d’affilée, le mois en cours ne casse rien', () => {
    expect(serieMois([], '2030-03')).toBe(0)
    expect(serieMois(['2030-01', '2030-02'], '2030-03')).toBe(2)
    expect(serieMois(['2029-12', '2030-01'], '2030-01')).toBe(2)
    expect(serieMois(['2029-12', '2030-02'], '2030-03')).toBe(1)
    expect(serieMois(['2030-01'], '2030-03')).toBe(0)
  })
})

const plan = () => ({
  version: 1,
  etapes: [{ id: 'a1', echeance: 'En janvier', titre: 'Étape fictive', details: ['d'], liens: [{ texte: 't', url: 'https://example.org' }] }],
  repartition,
  comptes: { date: '2000-01-01', groupes: [{ nom: 'g', lignes: [{ nom: 'n', detail: 'd', montant: 0 }] }] },
  reperes: [{ question: 'q', reponse: 'r' }],
  explications: [{ question: 'q', reponse: 'r', liens: [] }],
})
const valider = (change: (p: any) => void) => {
  const p: any = structuredClone(plan())
  change(p)
  return validerPlan(JSON.stringify(p))
}

describe('import du plan', () => {
  it('accepte un plan complet', () => {
    expect(validerPlan(JSON.stringify(plan()))).toEqual({ ok: true, plan: plan() })
  })
  it('complète les listes facultatives, ignore les champs inconnus', () => {
    const res = valider((p) => {
      delete p.etapes[0].details
      delete p.etapes[0].liens
      delete p.explications
      p.inconnu = 1
    })
    expect(res).toMatchObject({ ok: true, plan: { etapes: [{ details: [], liens: [] }], explications: [] } })
    expect(res.ok && 'inconnu' in res.plan).toBe(false)
  })
  it.each<[string, (p: any) => void]>([
    ['version', (p) => (p.version = 2)],
    ['étapes absentes', (p) => delete p.etapes],
    ['identifiant en double', (p) => p.etapes.push(p.etapes[0])],
    ['titre vide', (p) => (p.etapes[0].titre = '')],
    ['lien non https', (p) => (p.etapes[0].liens[0].url = 'http://example.org')],
    ['lien javascript', (p) => (p.explications[0].liens = [{ texte: 't', url: 'javascript:alert(1)' }])],
    ['parts ≠ 1', (p) => (p.repartition.matelasPlein[0].part = 0.1)],
    ['type inconnu', (p) => (p.repartition.matelasPlein[0].type = 'autre')],
    ['montant non numérique', (p) => (p.comptes.groupes[0].lignes[0].montant = '12')],
    ['date', (p) => (p.comptes.date = 'hier')],
    ['repère incomplet', (p) => delete p.reperes[0].reponse],
  ])('refuse : %s', (_label, change) => {
    const res = valider(change)
    expect(res.ok).toBe(false)
    expect(!res.ok && res.erreur.length).toBeGreaterThan(5)
  })
  it.each(['', 'pas du json', '[]', 'null'])('refuse « %s »', (text) => {
    expect(validerPlan(text).ok).toBe(false)
  })
})

describe('visibilité du module', () => {
  it('absent de la liste d’Alex, présent dans celle d’Antoine', () => {
    expect(modulesFor('alex').map((m) => m.id)).not.toContain('finances')
    expect(modulesFor('antoine').map((m) => m.id)).toContain('finances')
  })
  it('n’est pas épinglé', () => expect(PINNED_MODULES).not.toContain('finances'))
})
