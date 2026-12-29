import { describe, expect, it } from 'vitest'
import { blankPrep } from '../../src/modules/carnet/data/demo'
import { decodeText, parseImport } from '../../src/modules/carnet/importer'
import { claudePrompt, importResponse, newTrip } from '../../src/modules/carnet/logic'
import { amountFields, frozenDiff, overrun } from '../../src/modules/carnet/money'
import type { Expense } from '../../src/modules/carnet/types'

const e = (amount: number, extra: Partial<Expense> = {}): Expense => ({ id: 'x', cat: 'resto', label: '', amount, who: 'alex', day: '', at: 0, ...extra })
const step = (id: string) => blankPrep('v', 'Oslo').steps.find((s) => s.id === id)!
const trip = newTrip('a', 'A', 'both')

describe('anciens règlements', () => {
  it('fige l’écart réglé avant toute modification, une seule fois', () => {
    expect(frozenDiff({ ...trip, settled: true }, [e(100)])).toBe(50)
    expect(frozenDiff({ ...trip, settled: true, settledDiff: 10 }, [e(100)])).toBeNull()
    expect(frozenDiff(trip, [e(100)])).toBeNull()
  })
})

describe('dépense en devise', () => {
  const old = e(100, { orig: { amount: 110, currency: 'USD' } })
  const usd = { currency: 'USD', rate: 1.25 }
  it('garde le montant en euros tant que le montant saisi ne change pas', () => {
    expect(amountFields(old, 110, true, usd)).toEqual({ amount: 100, orig: { amount: 110, currency: 'USD' } })
    expect(amountFields(old, 100, false, { currency: null, rate: null })).toEqual({ amount: 100, orig: { amount: 110, currency: 'USD' } })
  })
  it('recalcule quand le montant change', () => {
    expect(amountFields(old, 125, true, usd)).toEqual({ amount: 100, orig: { amount: 125, currency: 'USD' } })
    expect(amountFields(old, 80, false, usd)).toEqual({ amount: 80, orig: null })
    expect(amountFields(undefined, 5, true, usd)).toEqual({ amount: 4, orig: { amount: 5, currency: 'USD' } })
  })
})

describe('import', () => {
  it('lit un CSV Excel en Windows-1252', () => {
    const bytes = Uint8Array.from('Libellé;Montant;Payé par\nDîner;10;Antoine', (c) => c.charCodeAt(0))
    expect(parseImport(decodeText(bytes), 'alex').rows[0]).toMatchObject({ label: 'Dîner', who: 'antoine' })
    expect(decodeText(new TextEncoder().encode('é'))).toBe('é')
  })
  it('reconnaît « Compte commun » et compte les payeurs inconnus', () => {
    const r = parseImport('libelle;montant;payé par\nA;10;Compte commun\nB;5;Zoé', 'alex')
    expect(r.rows.map((x) => x.who)).toEqual(['commun', 'alex'])
    expect(r.unknownPayers).toBe(1)
  })
  it('lit « Impacté à » et écarte les devises étrangères', () => {
    const r = parseImport('Title,Amount,Currency,Paid by,Impacted to\nA,100,EUR,Antoine,Alex\nB,100,USD,Antoine,Alex\nC,10,EUR,Alex,"Alex, Antoine"', 'alex')
    expect(r.rows.map((x) => [x.label, x.share])).toEqual([['A', 1], ['C', 0.5]])
    expect(r.foreign).toBe(1)
  })
  it('un remboursement isolé ne fait pas passer le fichier pour un relevé', () => {
    const r = parseImport('libelle;montant\nHôtel;300\nVol;200\nRemboursement;-50', 'alex')
    expect(r.rows.map((x) => x.amount)).toEqual([300, 200])
  })
  it('reconnaît les catégories de l’appli', () => {
    const r = parseImport('libelle;montant;catégorie\na;1;Restauration\nb;1;Transports sur place\nc;1;Transport\nBillet de train;1;', 'alex')
    expect(r.rows.map((x) => x.cat)).toEqual(['resto', 'local', 'transport', 'transport'])
  })
})

describe('Claude', () => {
  it('dit quoi lister pour les activités et la valise', () => {
    expect(claudePrompt(blankPrep('v', 'Oslo'), step('acts'), '')).toContain('Nom : lieu')
    expect(claudePrompt(blankPrep('v', 'Oslo'), step('pack'), '')).toContain('un objet par ligne')
  })
  it('lit une réponse en gras et prend le total en euros', () => {
    const b = importResponse(step('budget'), '**Transport** : 2 x 150 € soit 300 €\n- **Hébergement** : 3 nuits à 120 €, soit 360 €')
    expect(b.budget).toMatchObject({ transport: 300, logement: 360 })
  })
  it('laisse l’étape intacte si rien n’est reconnu', () => {
    const s = step('budget')
    expect(importResponse(s, 'désolé')).toBe(s)
  })
})

describe('alerte budget', () => {
  it('seulement quand une limite a été choisie', () => {
    expect(overrun(trip, [e(5000)])).toBe(0)
    expect(overrun({ ...trip, limit: 100, budgetSet: true }, [e(130)])).toBe(30)
  })
})
