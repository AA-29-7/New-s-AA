/** Reprise de l'historique : tableau collé, fichier CSV ou liste lue par Claude. Pur. */
import { CATEGORIES } from './data/demo'
import type { CatId, Expense, Payer } from './types'

export type ImportRow = Pick<Expense, 'day' | 'label' | 'amount' | 'cat' | 'who'> & { share?: number }

/** Excel français écrit souvent ses CSV en Windows-1252 plutôt qu'en UTF-8. */
export function decodeText(bytes: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

/** Mots qui rattachent une ancienne catégorie (ou un libellé) aux sept actuelles. L'ordre compte. */
const WORDS: [CatId, string][] = [
  ['courses', 'course|supermarche|carrefour|leclerc|auchan|monoprix|lidl|epicerie|grocer'],
  ['logement', 'logement|hebergement|hotel|airbnb|auberge|location|appart|booking'],
  ['resto', 'resto|restaurant|repas|diner|dejeuner|bar\\b|cafe|boulang|food|meal'],
  ['transport', 'transport|deplacement|vol|avion|train|sncf|taxi|uber|metro|bus|essence|peage|parking|flight'],
  ['activites', 'activite|musee|visite|billet|concert|sortie|loisir|ticket'],
  ['shopping', 'shopping|souvenir|cadeau|vetement|achat'],
]
const categoryOf = (text: string): CatId =>
  CATEGORIES.find((c) => plain(c.name) === plain(text))?.id ??
  WORDS.find(([, words]) => new RegExp(`\\b(${words})`).test(plain(text)))?.[0] ?? 'local'

function money(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  let s = String(value ?? '').replace(/[^\d,.-]/g, '')
  if (!/\d/.test(s)) return null
  // Le dernier séparateur est celui des décimales, l'autre celui des milliers.
  s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

function cells(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"'
        i++
      } else quoted = !quoted
    } else if (c === sep && !quoted) {
      out.push(cur)
      cur = ''
    } else cur += c
  }
  return [...out, cur].map((v) => v.trim())
}

const HEADERS = {
  day: /^(date|jour|day)/,
  label: /^(libelle|label|title|titre|description|nom|detail)/,
  amount: /^(montant|amount|total|prix|debit)/,
  category: /^(categorie|category|type)/,
  who: /^(paye|qui|paid|who)/,
  split: /^(impacte|pour|split|beneficiaire|concerne|impacted)/,
  currency: /^(devise|currency|monnaie)/,
}

type Raw = Record<keyof typeof HEADERS, unknown>

function readTable(text: string): Raw[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  const head = lines[0] ?? ''
  const sep = ['\t', ';', ','].find((s) => head.includes(s)) ?? ';'
  const names = cells(head, sep).map(plain)
  const at = Object.fromEntries(Object.entries(HEADERS).map(([k, re]) => [k, names.findIndex((n) => re.test(n))])) as Record<keyof Raw, number>
  if (at.amount < 0) throw new Error('Il faut une première ligne de titres avec une colonne « Montant ».')
  return lines.slice(1).map((line) => {
    const row = cells(line, sep)
    return Object.fromEntries(Object.entries(at).map(([k, i]) => [k, i < 0 ? '' : row[i]])) as Raw
  })
}

function readJson(text: string): Raw[] | null {
  try {
    const rows: unknown = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1))
    if (!Array.isArray(rows)) return null
    return rows.map((r) => ({ day: r?.date ?? r?.day, label: r?.label, amount: r?.amount, category: r?.category, who: r?.who, split: r?.split, currency: r?.currency }))
  } catch {
    return null
  }
}

const payerOf = (name: string): Payer | null =>
  name.includes('commun') ? 'commun' : name.startsWith('alex') ? 'alex' : name.startsWith('antoine') ? 'antoine' : null

/** Part d'Alex d'après la colonne « Impacté à » : un seul prénom = tout pour cette personne. */
function shareOf(split: string): number {
  const alex = split.includes('alex')
  const antoine = split.includes('antoine')
  return alex === antoine ? 0.5 : alex ? 1 : 0
}

/** `payer` : qui a payé quand le fichier ne le dit pas. */
export function parseImport(text: string, payer: Payer): { rows: ImportRow[]; rejected: number; unknownPayers: number; foreign: number } {
  const raw = (text.includes('[') && text.includes('{') && readJson(text)) || readTable(text)
  const amounts = raw.map((r) => money(r.amount))
  // Relevé bancaire : surtout des débits (négatifs) et personne indiqué. Sinon, un négatif est un remboursement.
  const negatives = amounts.filter((a) => a != null && a < 0).length
  const statement = negatives > 0 && negatives * 2 >= amounts.filter((a) => a != null && a !== 0).length && raw.every((r) => !String(r.who ?? '').trim())
  const rows: ImportRow[] = []
  let unknownPayers = 0
  let foreign = 0
  raw.forEach((r, i) => {
    const amount = amounts[i]
    if (amount == null || amount === 0 || (statement ? amount > 0 : amount < 0)) return
    const currency = plain(String(r.currency ?? ''))
    if (currency && !['eur', 'euro', 'euros', '€'].includes(currency)) {
      foreign++
      return
    }
    const label = String(r.label ?? '').trim()
    const category = String(r.category ?? '').trim()
    const name = plain(String(r.who ?? ''))
    const who = payerOf(name)
    if (name && !who) unknownPayers++
    const split = plain(String(r.split ?? ''))
    const share = shareOf(split)
    rows.push({
      day: String(r.day ?? '').trim(),
      label: label || category || 'Dépense importée',
      amount: Math.abs(amount),
      cat: categoryOf(category) !== 'local' || plain(category) === plain('Transports sur place') ? categoryOf(category) : categoryOf(label),
      who: who ?? payer,
      ...(split ? { share } : {}),
    })
  })
  return { rows, rejected: raw.length - rows.length - foreign, unknownPayers, foreign }
}

const key = (e: Pick<Expense, 'day' | 'label' | 'amount'>) => `${e.day}|${plain(e.label)}|${e.amount}`

/** Écarte ce qui est déjà dans le voyage (même jour, libellé et montant). */
export const dedupe = (rows: ImportRow[], existing: Pick<Expense, 'day' | 'label' | 'amount'>[]) => {
  const seen = new Set(existing.map(key))
  return rows.filter((r) => !seen.has(key(r)))
}

export const IMPORT_PROMPT = [
  'Voici un relevé ou une capture de dépenses de voyage (joins le fichier à ce message).',
  'Montants en euros. Réponds uniquement avec une liste JSON : [{"date":"2024-03-12","label":"…","amount":12.5,"category":"transport, logement, restaurant, activités, courses, shopping ou local","who":"Alex, Antoine, commun ou vide"}].',
  'N’invente rien : une ligne illisible est omise.',
].join('\n')
