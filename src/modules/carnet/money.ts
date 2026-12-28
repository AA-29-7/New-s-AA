/** Comptes entre les deux : solde restant, solde global, budget, devises. Pur. */
import { balance, budgetBounds, eur, totalOf } from './logic'
import type { Expense, Trip } from './types'

type Settlement = Pick<Trip, 'settled' | 'settledDiff'>

/** Ce qui reste dû sur un voyage : l'écart actuel moins ce qui a déjà été réglé (> 0 : Antoine doit). */
export function outstanding(trip: Settlement, expenses: Expense[]): number {
  const { diff } = balance(expenses)
  return diff - (trip.settledDiff ?? (trip.settled ? diff : 0))
}

export function owes(amount: number): string {
  if (Math.abs(amount) < 1) return 'Vous êtes quittes'
  return amount > 0 ? `Antoine doit ${eur(amount)} à Alex` : `Alex doit ${eur(-amount)} à Antoine`
}

export const globalBalanceText = (trips: Trip[], expensesOf: (t: Trip) => Expense[]) =>
  owes(trips.filter((t) => t.owner === 'both').reduce((sum, t) => sum + outstanding(t, expensesOf(t)), 0))

/** Montant au-dessus de la limite du voyage (0 si on est dedans). */
export const overrun = (trip: Trip, expenses: Expense[]) => (trip.budgetSet ? Math.max(0, totalOf(expenses) - budgetBounds(trip).limit) : 0)

/** Règlement enregistré sans son montant (avant `settledDiff`) : l'écart à figer avant de modifier les dépenses. */
export const frozenDiff = (trip: Settlement, expenses: Expense[]): number | null =>
  trip.settled && trip.settledDiff == null ? balance(expenses).diff : null

/** Montant en euros à enregistrer : une dépense dont le montant saisi n'a pas changé garde sa valeur. */
export function amountFields(expense: Expense | undefined, value: number, foreign: boolean, trip: Pick<Trip, 'currency' | 'rate'>): Pick<Expense, 'amount' | 'orig'> {
  const rate = trip.currency && trip.rate ? trip.rate : null
  if (expense) {
    const shownForeign = !!expense.orig && !!rate && expense.orig.currency === trip.currency
    const shown = shownForeign ? expense.orig!.amount : expense.amount
    if (foreign === shownForeign && value === shown) return { amount: expense.amount, orig: expense.orig ?? null }
  }
  return foreign && rate ? { amount: toEur(value, rate), orig: { amount: value, currency: trip.currency! } } : { amount: value, orig: null }
}

/** `rate` : unités de la devise pour 1 €. */
export const toEur = (amount: number, rate: number) => Math.round((amount / rate) * 100) / 100

export function parseRate(response: unknown, currency: string): number | null {
  const rate = (response as { rates?: Record<string, unknown> } | null)?.rates?.[currency.toUpperCase()]
  return typeof rate === 'number' && rate > 0 ? rate : null
}

/** Taux du jour (service gratuit de la Banque centrale européenne, sans clé). */
export async function fetchRate(currency: string): Promise<number | null> {
  try {
    const res = await fetch(`https://api.frankfurter.app/latest?from=EUR&to=${encodeURIComponent(currency.toUpperCase())}`)
    return res.ok ? parseRate(await res.json(), currency) : null
  } catch {
    return null
  }
}
