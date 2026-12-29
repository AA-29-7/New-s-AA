/**
 * Lecture du classeur « Récap des budgets des voyages » : une feuille de récapitulatif,
 * puis une feuille par voyage (catégorie, total, explication). Pur.
 */
import { CATEGORIES } from './data/demo'
import type { CatId, Expense, Payer, Trip } from './types'

/** Une case : `x` vers la droite, `y` vers le bas. `num` : valeur brute d'une cellule numérique. */
export interface Cell {
  x: number
  y: number
  text: string
  num?: number
}

export interface SheetLine {
  /** Stable d'un import à l'autre : sert d'identifiant à la dépense. */
  key: string
  name: string
  cat: CatId
  who: Payer
  amount: number
  note: string
  orig?: { amount: number; currency: string }
}

export interface DayMonth {
  day: number
  month: number
}

export interface SheetTrip {
  name: string
  country: string
  from: DayMonth
  to: DayMonth
  /** Année écrite dans la feuille, quand il y en a une. */
  year?: number
  comment: string
  lines: SheetLine[]
  /** Ce qui n'a pas pu être repris de la feuille, à montrer avant d'importer. */
  issues: string[]
  /** Total écrit dans la feuille, et somme des lignes lues. */
  total: number
  sum: number
}

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const cents = (n: number) => Math.round(n * 100) / 100
const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre']

/** Villes courantes : accents et pays, que le classeur ne précise pas. */
const PLACES: Record<string, [string, string]> = Object.fromEntries(
  (
    [
      ['France', 'Paris|Nice|Lyon|Marseille|Bordeaux|Lille|Annecy|Biarritz|La Rochelle|Puy du Fou|Saint-Malo|Strasbourg'],
      ['Italie', 'Rome|Milan|Venise|Florence|Naples|Côme|Turin|Bologne'],
      ['Espagne', 'Alicante|Barcelone|Madrid|Séville|Valence|Malaga|Bilbao|Majorque'],
      ['Portugal', 'Lisbonne|Porto|Faro|Madère'],
      ['Royaume-Uni', 'Londres|Édimbourg|Manchester'],
      ['Grèce', 'Athènes|Santorin|Crète|Corfou'],
      ['Pays-Bas', 'Amsterdam|Rotterdam'],
      ['Belgique', 'Bruxelles|Bruges'],
      ['Allemagne', 'Berlin|Munich|Hambourg'],
      ['Autriche', 'Vienne|Salzbourg'],
      ['Tchéquie', 'Prague'],
      ['Hongrie', 'Budapest'],
      ['Danemark', 'Copenhague'],
      ['Maroc', 'Marrakech|Essaouira'],
    ] as const
  ).flatMap(([country, list]) => list.split('|').map((name) => [slug(name), [name, country]])),
)

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())

const LINE_CATS: [RegExp, CatId][] = [
  [/^deplacement|^transports? sur place/, 'local'],
  [/^(cafe|bar|resto|restaurant)/, 'resto'],
  [/^(nour+iture|course)/, 'courses'],
  [/^(visite|musee|activite|billet-pour|trottinette)/, 'activites'],
  [/^(kdo|cadeau|souvenir|supp|shopping)/, 'shopping'],
  [/^(hebergement|hotel|logement)/, 'logement'],
  [/^(avion|vol|train|autoroute|essence|peage|visa|transport)/, 'transport'],
]
const catOf = (name: string): CatId =>
  LINE_CATS.find(([re]) => re.test(slug(name)))?.[1] ?? CATEGORIES.find((c) => slug(c.name) === slug(name))?.id ?? 'local'

/** « 1,234.56€ », « £83.60 », « 84 » ou une cellule numérique. */
function money(cell: Cell): { value: number; pound: boolean } | null {
  if (cell.num !== undefined) return { value: cell.num, pound: false }
  const t = cell.text.replace(/\s/g, '')
  const m = /^(£)?(-?\d[\d.,]*)(€)?$/.exec(t)
  if (!m) return null
  let s = m[2]
  // Le dernier séparateur suivi d'un ou deux chiffres est la virgule des décimales.
  const dec = /[.,](\d{1,2})$/.exec(s)
  s = (dec ? s.slice(0, dec.index) : s).replace(/[.,]/g, '') + (dec ? `.${dec[1]}` : '')
  return { value: Number(s), pound: !!m[1] }
}

function rowsOf(cells: Cell[]): Cell[][] {
  const rows: Cell[][] = []
  for (const cell of [...cells].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows[rows.length - 1]
    if (row && cell.y - row[0].y < 0.6) row.push(cell)
    else rows.push([cell])
  }
  return rows.map((r) => r.sort((a, b) => a.x - b.x))
}

const textOf = (cells: Cell[]) => cells.map((c) => c.text).join(' ')

function readDates(text: string): Pick<SheetTrip, 'from' | 'to' | 'year'> | null {
  const m = /du (\d{1,2})(?:er)? ?([a-z]+)? au (\d{1,2})(?:er)? ([a-z]+) ?(\d{4})?/.exec(slug(text).replace(/-/g, ' '))
  if (!m) return null
  const month = MONTHS.indexOf(m[4]) + 1
  const first = m[2] ? MONTHS.indexOf(m[2]) + 1 : month
  if (!month || !first) return null
  return { from: { day: Number(m[1]), month: first }, to: { day: Number(m[3]), month }, ...(m[5] ? { year: Number(m[5]) } : {}) }
}

/** `centered` : en PDF, catégorie et montant sont centrés en face de leurs explications. */
function parseTrip(cells: Cell[], centered: boolean): SheetTrip | null {
  const rows = rowsOf(cells)
  const header = rows.findIndex((r) => r.some((c) => /explication/i.test(c.text)))
  if (header < 0) return null
  const title = textOf(rows.slice(0, header).flat())
  const dates = readDates(title)
  const rawName = /budget\s+(?!utilis)([^\n]+?)(?=\s+du\s+(?:\d|xx)|\n|\s+budget|$)/i.exec(title)?.[1]?.trim()
  if (!dates || !rawName) return null

  const poundX = centered ? undefined : rows[header].find((c) => c.text.includes('£'))?.x
  const body = rows.slice(header + 1).map((r) => r.map((c) => (c.num !== undefined && c.x === poundX ? { x: c.x, y: c.y, text: `£${c.num.toFixed(2)}` } : c)))
  const amountOf = (r: Cell[]) => r.slice(1).map(money).find((m) => m && !m.pound)
  const totalAt = body.findIndex((r) => slug(r[0].text) === 'total' && amountOf(r))
  if (totalAt < 0) return null
  const table = body.slice(0, totalAt)
  const total = amountOf(body[totalAt])!.value
  if (!total) return null

  // Les colonnes de montants délimitent les explications, à droite.
  const amountXs = [...table, body[totalAt]].flatMap((r) => r.slice(1).filter((c) => money(c)).map((c) => c.x))
  const edge = Math.max(...amountXs)
  const isLabelRow = (r: Cell[]) => r[0].x < edge && !money(r[0]) && r.slice(1).some((c) => c.x <= edge && money(c))
  const notes = table.flatMap((r) => r.filter((c) => c.x > edge && !money(c)))
  const stop = table.find((r) => slug(r[0].text) === 'sous-total')?.[0].y ?? Infinity
  const labelRows = table.filter(isLabelRow)

  let next = 0
  const lines: SheetLine[] = []
  const seen = new Map<string, number>()
  labelRows.forEach((r, i) => {
    const y = r[0].y
    const taken: Cell[] = []
    // Bloc centré : sa dernière ligne est aussi loin sous le libellé que la première au-dessus.
    const below = labelRows[i + 1]?.[0].y ?? Infinity
    const first = notes[next]
    const last = !centered ? below - 0.5 : first && first.y <= y + 6 ? 2 * y - first.y + 6 : -Infinity
    while (next < notes.length && notes[next].y <= last) taken.push(notes[next++])
    const amount = amountOf(r)?.value
    if (!amount || y === stop) return
    const name = r[0].text.trim()
    const n = (seen.get(slug(name)) ?? 0) + 1
    seen.set(slug(name), n)
    const pound = r.map(money).find((m) => m?.pound)
    // Une ligne du classeur par dépense détaillée ; les morceaux d'une même ligne se recollent.
    const note = rowsOf(taken)
      .map(textOf)
      .join('\n')
      .split('\n')
      .map((s) => s.replace(/^\s*-\s*/, '').trim())
      .filter(Boolean)
      .join(', ')
    lines.push({
      key: n > 1 ? `${slug(name)}-${n}` : slug(name),
      name,
      cat: catOf(name),
      who: 'commun',
      amount,
      note,
      ...(pound ? { orig: { amount: pound.value, currency: 'GBP' } } : {}),
    })
  })

  const split = splitAdvances(lines, body.slice(totalAt + 1))
  const sum = cents(split.lines.reduce((s, l) => s + l.amount, 0))
  const place = PLACES[slug(rawName)]
  return {
    name: place?.[0] ?? titleCase(rawName),
    country: place?.[1] ?? '',
    ...dates,
    comment: '',
    lines: split.lines,
    issues: split.issues,
    total,
    sum,
  }
}

/** « Antoine a avancé » sous le tableau : ces montants quittent le compte commun. */
function splitAdvances(lines: SheetLine[], rows: Cell[][]): { lines: SheetLine[]; issues: string[] } {
  const issues: string[] = []
  let who: Payer | null = null
  const out = [...lines]
  for (const r of rows) {
    const text = textOf(r).trim()
    const by = /^(alex|antoine)\S* a avanc/i.exec(text)
    if (by) {
      who = by[1].toLowerCase() as Payer
      continue
    }
    const m = /^(\d+(?:[.,]\d{1,2})?)\s*€?\s+(\S.*)$/.exec(text)
    if (!who) continue
    if (!m) {
      // Une somme seule est le total des avances.
      if (!/^[\d\s.,€]*$/.test(text)) issues.push(`avance illisible « ${text} »`)
      continue
    }
    const amount = Number(m[1].replace(',', '.'))
    const label = m[2].trim()
    const word = slug(label).split('-')[0]
    const holds = (l: SheetLine, s: string) => l.who === 'commun' && l.amount >= amount && slug(s).split('-').includes(word)
    const source = out.find((l) => holds(l, l.name)) ?? out.find((l) => holds(l, l.note))
    if (!source) {
      issues.push(`avance non rattachée « ${text} », laissée au compte commun`)
      continue
    }
    const at = out.indexOf(source)
    const key = `${source.key}-${who}`
    const already = out.find((l) => l.key === key)
    const { orig: _orig, ...rest } = source
    out[at] = { ...rest, amount: cents(source.amount - amount) }
    if (already) {
      already.amount = cents(already.amount + amount)
      already.note += `, ${label}`
    } else out.splice(at + 1, 0, { ...rest, key, who, amount, note: `Avancé : ${label}` })
  }
  return { lines: out.filter((l) => l.amount > 0), issues }
}

/** Commentaires du récapitulatif, par nom de voyage et date de départ. */
function readRecap(cells: Cell[]): Map<string, string> {
  const out = new Map<string, string>()
  const rows = rowsOf(cells)
  const header = rows.findIndex((r) => r.some((c) => slug(c.text) === 'commentaire'))
  if (header < 0) return out
  const x = rows[header].find((c) => slug(c.text) === 'commentaire')!.x
  // La colonne du commentaire commence après la dernière colonne de montants.
  for (const r of rows.slice(header + 1)) {
    const amounts = r.filter((c) => money(c)).map((c) => c.x)
    if (!amounts.length) continue
    const comment = r.filter((c) => !money(c) && c.x > Math.max(...amounts) && c.x >= x - (x - Math.max(...amounts))).map((c) => c.text).join(' ')
    const day = /\d+/.exec(r[1]?.text ?? '')?.[0]
    out.set(`${slug(r[0].text)}|${day}`, comment.trim())
  }
  return out
}

export function parseWorkbook(pages: Cell[][], centered: boolean): { trips: SheetTrip[]; warnings: string[] } {
  const comments = new Map(pages.flatMap((p) => [...readRecap(p)]))
  const trips = pages.flatMap((p) => parseTrip(p, centered) ?? [])
  for (const t of trips) t.comment = comments.get(`${slug(t.name)}|${t.from.day}`) ?? ''
  // Rien ne doit disparaître en silence : voyage du récapitulatif, feuille ou avance non lus.
  const warnings = [...comments.keys()]
    .map((k) => k.split('|'))
    .filter(([name, day]) => !trips.some((t) => slug(t.name) === name && String(t.from.day) === day))
    .map(([name]) => `${titleCase(name.replace(/-/g, ' '))} : détail non lu`)
  for (const page of pages) {
    const rows = rowsOf(page)
    const header = rows.findIndex((r) => r.some((c) => /explication/i.test(c.text)))
    if (header < 0 || parseTrip(page, centered)) continue
    const title = textOf(rows.slice(0, header).flat()).replace(/\s+/g, ' ')
    if (!/\bXX\b/i.test(title)) warnings.push(`Feuille non lue : ${title.replace(/BUDGET UTILIS\S*(\s+[\d.,]+\s*€)?/i, '').replace(/\s+/g, ' ').trim() || 'sans titre'}`)
  }
  warnings.push(...trips.flatMap((t) => t.issues.map((i) => `${t.name} : ${i}`)))
  return { trips, warnings }
}

const iso = (year: number, d: DayMonth) => `${year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`

export function datesOf(t: SheetTrip, year: number): { start: string; end: string } {
  return { start: iso(year, t.from), end: iso(t.to.month < t.from.month ? year + 1 : year, t.to) }
}

/**
 * Le classeur ne donne pas l'année : les voyages y sont rangés du plus ancien au plus récent,
 * et le dernier est passé. On remonte la liste en prenant à chaque fois l'occasion la plus proche.
 */
export function guessYears(trips: SheetTrip[], today: Date): number[] {
  let before = iso(today.getFullYear(), { day: today.getDate(), month: today.getMonth() + 1 })
  const years: number[] = []
  for (let i = trips.length - 1; i >= 0; i--) {
    const t = trips[i]
    let year = t.year ?? Number(before.slice(0, 4))
    if (!t.year) while (datesOf(t, year).end > before) year--
    years[i] = year
    before = datesOf(t, year).start
  }
  return years
}

const monthDay = (d: DayMonth) => `${String(d.month).padStart(2, '0')}${String(d.day).padStart(2, '0')}`
export const tripDocId = (t: SheetTrip, year: number) => `xl-${slug(t.name)}-${year}-${monthDay(t.from)}`

/**
 * Le voyage commun déjà présent pour chaque voyage du fichier, pris une seule fois.
 * D'abord la même année (même import, ou même nom et même mois) ; sinon le même jour d'une autre année,
 * pour retrouver un voyage dont l'année a été corrigée.
 */
export function matchTrips<T extends Pick<Trip, 'id' | 'name' | 'start' | 'owner'>>(
  trips: SheetTrip[],
  years: number[],
  existing: T[],
  today = new Date(),
): (T | undefined)[] {
  const now = iso(today.getFullYear(), { day: today.getDate(), month: today.getMonth() + 1 })
  const out: (T | undefined)[] = trips.map(() => undefined)
  const free = new Set(existing.filter((e) => e.owner === 'both'))
  const pass = (same: (e: T, t: SheetTrip, year: number) => boolean) =>
    trips.forEach((t, i) => {
      if (out[i]) return
      const found = [...free].find((e) => same(e, t, years[i]))
      if (found) {
        out[i] = found
        free.delete(found)
      }
    })
  pass((e, t, year) => e.id === tripDocId(t, year))
  pass((e, t, year) => slug(e.name) === slug(t.name) && e.start.slice(0, 7) === `${year}-${monthDay(t.from).slice(0, 2)}`)
  // Année corrigée : un an d'écart au plus, et jamais un voyage encore à venir.
  pass(
    (e, t, year) =>
      e.start <= now &&
      Math.abs(Number(e.start.slice(0, 4)) - year) <= 1 &&
      (new RegExp(`^xl-${slug(t.name)}-\\d{4}-${monthDay(t.from)}$`).test(e.id) ||
        (slug(e.name) === slug(t.name) && e.start.slice(5).replace('-', '') === monthDay(t.from))),
  )
  return out
}

export const expenseDocId = (tripId: string, key: string) => `${tripId}-xl-${key}`

type Stored = Pick<Expense, 'id' | 'amount' | 'label' | 'note'>

/** Ce qu'il faut écrire pour que le voyage colle au fichier, sans toucher aux dépenses saisies à la main. */
export function planExpenses(tripId: string, lines: SheetLine[], existing: Stored[]) {
  const imported = existing.filter((e) => e.id.startsWith(`${tripId}-xl-`))
  const free = new Set(imported)
  const found: (string | undefined)[] = lines.map(() => undefined)
  const pass = (same: (e: Stored, l: SheetLine) => boolean) =>
    lines.forEach((l, i) => {
      const e = found[i] ? undefined : [...free].find((x) => same(x, l))
      if (e) {
        found[i] = e.id
        free.delete(e)
      }
    })
  // Le contenu d'abord : insérer une ligne « Resto » ne déplace pas les corrections faites sur les autres.
  pass((e, l) => e.label === l.name && !!l.note && e.note === l.note)
  pass((e, l) => e.label === l.name && e.amount === l.amount)
  pass((e, l) => e.id === expenseDocId(tripId, l.key))

  const used = new Set(existing.map((e) => e.id))
  const create: { id: string; line: SheetLine }[] = []
  const update: { id: string; line: SheetLine }[] = []
  lines.forEach((line, i) => {
    const match = found[i]
    if (match) return update.push({ id: match, line })
    let id = expenseDocId(tripId, line.key)
    for (let n = 2; used.has(id); n++) id = `${expenseDocId(tripId, line.key)}-${n}`
    used.add(id)
    create.push({ id, line })
  })
  return { create, update, remove: [...free].map((e) => e.id), manual: existing.length - imported.length }
}

/**
 * Payeur à enregistrer à la mise à jour : celui du classeur s'il a changé depuis le dernier import,
 * sinon rien, pour garder une correction faite dans l'appli.
 */
export function payerUpdate(stored: Pick<Expense, 'id' | 'note' | 'fileWho'>, line: Pick<SheetLine, 'who'>): Pick<Expense, 'who' | 'fileWho'> | Pick<Expense, 'fileWho'> {
  // Imports d'avant `fileWho` : seules les avances (notées « Avancé : ») avaient un payeur, inscrit dans leur
  // identifiant. Un libellé comme « Cadeau Antoine » n'en est pas une.
  const advance = stored.note?.startsWith('Avancé : ') ? /-(alex|antoine)(-\d+)?$/.exec(stored.id)?.[1] : undefined
  const before = stored.fileWho ?? ((advance as Payer | undefined) ?? 'commun')
  return before === line.who ? { fileWho: line.who } : { who: line.who, fileWho: line.who }
}
