import { describe, expect, it } from 'vitest'
import { balance, balanceText, eur, newTrip } from '../../src/modules/carnet/logic'
import { globalBalanceText, outstanding, overrun, parseRate, toEur } from '../../src/modules/carnet/money'
import type { Expense } from '../../src/modules/carnet/types'

const e = (who: Expense['who'], amount: number, share?: number): Expense => ({ id: `${who}${amount}`, cat: 'resto', label: '', amount, who, day: '', at: 0, ...(share === undefined ? {} : { share }) })
const trip = newTrip('a', 'A', 'both')

describe('partage', () => {
  it('compte 50/50 sans part indiquée, sinon la part d’Alex', () => {
    expect(balance([e('alex', 100)]).diff).toBe(50)
    expect(balance([e('alex', 100, 0.7)]).diff).toBeCloseTo(30)
    expect(balance([e('alex', 100, 1)]).diff).toBe(0)
    expect(balance([e('alex', 100, 0)]).diff).toBe(100)
    expect(balance([e('antoine', 100, 1)]).diff).toBe(-100)
    expect(balance([e('commun', 100, 0)]).diff).toBe(0)
  })
})

describe('après un règlement', () => {
  const settled = { ...trip, settled: true, settledDiff: 50 }
  it('ne réclame que l’écart apparu depuis', () => {
    expect(outstanding(settled, [e('alex', 100)])).toBe(0)
    expect(outstanding(settled, [e('alex', 100), e('alex', 20)])).toBe(10)
    expect(balanceText(settled, [e('alex', 100), e('alex', 20)])).toBe(`Antoine doit ${eur(10)} à Alex`)
  })
  it('rend la différence si une dépense réglée est supprimée ou réduite', () => {
    expect(balanceText(settled, [e('alex', 40)])).toBe(`Alex doit ${eur(30)} à Antoine`)
  })
  it('additionne les voyages communs seulement', () => {
    const b = newTrip('b', 'B', 'both')
    const solo = newTrip('c', 'C', 'alex')
    const by: Record<string, Expense[]> = { a: [e('alex', 100)], b: [e('antoine', 40)], c: [e('antoine', 999)] }
    expect(globalBalanceText([trip, b, solo], (t) => by[t.id])).toBe(`Antoine doit ${eur(30)} à Alex`)
    expect(globalBalanceText([], () => [])).toBe('Vous êtes quittes')
  })
})

describe('budget et devises', () => {
  it('signale le dépassement de la limite', () => {
    expect(overrun({ ...trip, limit: 100, budgetSet: true }, [e('alex', 130)])).toBe(30)
    expect(overrun({ ...trip, limit: 100, budgetSet: true }, [e('alex', 100)])).toBe(0)
  })
  it('convertit au taux du voyage (unités pour 1 €)', () => {
    expect(toEur(110, 1.1)).toBe(100)
    expect(toEur(10, 3)).toBe(3.33)
  })
  it('lit le taux d’une réponse, sinon rien', () => {
    expect(parseRate({ rates: { USD: 1.08 } }, 'usd')).toBe(1.08)
    expect(parseRate({ rates: {} }, 'USD')).toBeNull()
    expect(parseRate(null, 'USD')).toBeNull()
  })
})
