/** Cours crypto (CoinGecko, sans clé) : lire la réponse et composer la ligne. Fonctions pures. */
import { isoDate } from '../lib/dates'

export type Quote = { symbol: string; price: string; change?: string; up: boolean }
export type Cours = { at: string; quotes: Quote[] }

const COINS = [
  ['bitcoin', 'BTC'],
  ['ethereum', 'ETH'],
  ['solana', 'SOL'],
] as const

export const COURS_URL =
  `https://api.coingecko.com/api/v3/simple/price?ids=${COINS.map(([id]) => id).join(',')}` +
  '&vs_currencies=eur&include_24hr_change=true'

export const FRESH_MS = 5 * 60 * 1000

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

const euros = (n: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: n < 100 ? 2 : 0,
    maximumFractionDigits: n < 100 ? 2 : 0,
  }).format(n)

const percent = (n: number) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(n))} %`

export function parseCours(json: unknown, at: Date): Cours | null {
  const quotes = COINS.flatMap(([id, symbol]) => {
    const coin = (json as Record<string, { eur?: unknown; eur_24h_change?: unknown }> | null)?.[id]
    const price = coin?.eur
    if (!num(price)) return []
    const change = coin?.eur_24h_change
    return [{ symbol, price: euros(price), change: num(change) ? percent(change) : undefined, up: num(change) && change >= 0 }]
  })
  return quotes.length ? { at: at.toISOString(), quotes } : null
}

export const isFresh = (c: Cours | null, now: Date): boolean => !!c && now.getTime() - new Date(c.at).getTime() < FRESH_MS

const two = (n: number) => String(n).padStart(2, '0')

/** L'heure de la valeur montrée, avec sa date si elle n'est pas d'aujourd'hui. */
export function stamp(c: Cours, now: Date): string {
  const at = new Date(c.at)
  const time = `${two(at.getHours())}:${two(at.getMinutes())}`
  return isoDate(at) === isoDate(now) ? `mis à jour ${time}` : `mis à jour le ${two(at.getDate())}/${two(at.getMonth() + 1)} à ${time}`
}
