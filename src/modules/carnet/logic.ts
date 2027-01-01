import { daysBetween, parseIso } from '../../shared/lib/dates'
import { CATEGORIES } from './data/demo'
import { outstanding, owes } from './money'
import type { CatId, Expense, Notebook, NotebookPage, Offer, PrepTrip, Step, Trip, StepId, Activity } from './types'
import type { Owner, Person } from '../../shared/person'
import { PERSONS, nameOf } from '../../shared/people'

/**
 * Règles métier du Carnet de voyage : fonctions pures, testées dans tests/unit.
 */

/** « 1 072 € » (espace insécable avant le symbole). */
export const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
export const totalOf = (expenses: Expense[]) => sum(expenses.map((e) => e.amount))

export interface Balance {
  paidByAlex: number
  paidByAntoine: number
  fromSavings: number
  /** > 0 : Antoine doit ce montant à Alex ; < 0 : Alex doit à Antoine. */
  diff: number
  quits: boolean
}

/**
 * Qui doit quoi : on ne compte que les dépenses payées par Alex ou Antoine.
 * Les dépenses de l'épargne commune n'entrent jamais dans le calcul.
 */
export function balance(expenses: Expense[]): Balance {
  const paidByAlex = sum(expenses.filter((e) => e.who === 'alex').map((e) => e.amount))
  const paidByAntoine = sum(expenses.filter((e) => e.who === 'antoine').map((e) => e.amount))
  const fromSavings = sum(expenses.filter((e) => e.who === 'commun').map((e) => e.amount))
  // Celui qui paie avance la part de l'autre.
  const diff = sum(expenses.map((e) => (e.who === 'alex' ? e.amount * (1 - (e.share ?? 0.5)) : e.who === 'antoine' ? -e.amount * (e.share ?? 0.5) : 0)))
  return { paidByAlex, paidByAntoine, fromSavings, diff, quits: Math.abs(diff) < 1 }
}

export function balanceText(trip: Pick<Trip, 'owner' | 'settled' | 'settledDiff'>, expenses: Expense[]): string {
  return trip.owner === 'both' ? owes(outstanding(trip, expenses)) : 'Rien à partager'
}

/** Idéal et limite d'un voyage ; déduits du total quand ils ne sont pas fixés. */
export function budgetBounds(trip: Pick<Trip, 'ideal' | 'limit' | 'total'>) {
  return {
    ideal: trip.ideal ?? Math.round((trip.total * 0.95) / 50) * 50,
    limit: trip.limit ?? Math.round((trip.total * 1.2) / 50) * 50,
  }
}

export type BudgetLevel = 'under' | 'overIdeal' | 'overLimit'

export function budgetStatus(total: number, ideal: number, limit: number): { level: BudgetLevel; label: string } {
  if (total > limit) return { level: 'overLimit', label: 'Au-dessus de la limite' }
  if (total > ideal) return { level: 'overIdeal', label: `${eur(total - ideal)} au-dessus de l’idéal` }
  return { level: 'under', label: 'Sous l’idéal' }
}

/** Position (0 à 1) sur la jauge, plafonnée à 115 % de la limite. */
export function gaugePosition(value: number, limit: number): number {
  const max = limit * 1.15
  return max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
}

export const stepsDone = (steps: Step[]) => steps.filter((s) => s.status === 'ok').length

/** Étape suggérée : la première qui n'est pas validée. */
export const suggestedStep = (steps: Step[]) => steps.find((s) => s.status !== 'ok')

export const budgetTotal = (step: Step | undefined) => (step?.budget ? sum(Object.values(step.budget)) : 0)

export const plannedBudget = (prep: PrepTrip) => budgetTotal(prep.steps.find((s) => s.id === 'budget'))

export function stepSummary(step: Step, prep: PrepTrip): string {
  if (step.kind === 'budget') return `${eur(budgetTotal(step))} au total`
  if (step.kind === 'pack') {
    const all = [...prep.pack.alex, ...prep.pack.antoine, ...prep.pack.commun]
    return `${all.filter((i) => i.done).length}/${all.length} affaires prêtes`
  }
  if (step.kind === 'acts') {
    const booked = prep.activities.filter((a) => a.status > 0).length
    return `${prep.activities.length} activités · ${booked} réservée(s)`
  }
  const first = step.proposals[step.selected]?.[0]
  return step.filled && first?.v ? first.v : 'À remplir'
}

/**
 * Régénération : seules les lignes non gardées changent ; chaque ligne passe
 * à sa proposition suivante, l'ancienne valeur retourne en fin de liste.
 */
export function regenerate(step: Step): Step {
  const proposals = step.proposals.map((lines, i) =>
    i !== step.selected
      ? lines
      : lines.map((l) => {
          if (l.locked || l.alts.length === 0) return l
          const [next, ...rest] = l.alts
          return { ...l, v: next, alts: l.v ? [...rest, l.v] : rest }
        }),
  )
  const status = step.status === 'todo' || step.status === 'wip' ? 'ia' : step.status
  return { ...step, proposals, status, filled: true }
}

/**
 * Import d'une réponse collée depuis Claude : une ligne « Libellé : valeur »
 * remplit la ligne du même libellé ; les autres lignes remplissent, dans
 * l'ordre, les lignes restantes. Les lignes gardées ne changent pas.
 */
export function importResponse(step: Step, text: string): Step {
  // Claude met volontiers des libellés en gras.
  text = text.replace(/\*\*|__|^\s*#+\s*/gm, '')
  if (step.kind === 'budget' && step.budget) return importBudget(step, text)
  const rows = text
    .split('\n')
    .map((r) => r.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
  if (rows.length === 0) return step
  const lines = step.proposals[step.selected].map((l) => ({ ...l }))
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
  const touched = new Set<number>()
  const rest: string[] = []
  for (const row of rows) {
    const m = /^([^:]{1,40}?)\s*:\s*(.+)$/.exec(row)
    // Un « Jour 7 » absent de l'itinéraire est ajouté, pas perdu.
    const day = step.id === 'itin' && m ? /^jour\s*(\d{1,2})$/.exec(norm(m[1])) : null
    if (day && !lines.some((l) => norm(l.k) === `jour ${day[1]}`)) lines.push({ k: `Jour ${day[1]}`, v: '', alts: [], locked: false })
    const i = m ? lines.findIndex((l, k) => !touched.has(k) && (day ? norm(l.k) === `jour ${day[1]}` : norm(l.k).startsWith(norm(m[1])))) : -1
    if (m && i >= 0) {
      if (!lines[i].locked) lines[i].v = m[2].trim()
      touched.add(i)
    } else rest.push(row)
  }
  for (const row of rest) {
    const i = lines.findIndex((l, k) => !touched.has(k) && !l.locked)
    if (i < 0) break
    lines[i].v = row
    touched.add(i)
  }
  const proposals = step.proposals.map((p, i) => (i === step.selected ? lines : p))
  return { ...step, proposals, status: step.status === 'ok' ? 'ok' : 'ia', filled: true }
}

/** Demande à copier pour générer une étape avec Claude. */
export function claudePrompt(prep: PrepTrip, step: Step, adjust: string, trip?: { start: string; end: string; origin: string }): string {
  const lines = step.proposals[step.selected] ?? []
  const kept = lines.filter((l) => l.locked && l.v).map((l) => `- ${l.k} : ${l.v}`)
  let wanted = lines.filter((l) => !l.locked).map((l) => `- ${l.k} :`)
  if (step.kind === 'budget') wanted = CATEGORY_NAMES.map(([, name]) => `- ${name} :`)
  // L'itinéraire couvre tout le séjour, même au-delà des lignes déjà créées.
  if (step.id === 'itin' && trip?.start && trip.end) {
    wanted = Array.from({ length: tripDays(trip) }, (_, i) => `Jour ${i + 1}`)
      .filter((k) => !lines.some((l) => l.locked && l.k === k))
      .map((k) => `- ${k} :`)
  }
  const about = prep.about
  const tastes = about
    ? [
        about.reason && `Raison du voyage : ${about.reason}.`,
        about.pace && `Rythme : ${about.pace}.`,
        about.tastes && `Nous aimons : ${about.tastes}.`,
        about.avoid && `À éviter : ${about.avoid}.`,
      ].filter(Boolean).join('\n')
    : ''
  return [
    `Nous préparons un voyage à deux : ${prep.name}.`,
    `Budget idéal ${eur(prep.ideal)}, limite ${eur(prep.limit)}.`,
    trip?.origin ? `Départ de ${trip.origin}.` : '',
    trip?.start ? `Dates : du ${trip.start} au ${trip.end}.` : '',
    tastes,
    `Étape à préparer : ${step.title}.`,
    kept.length ? `À garder tel quel :\n${kept.join('\n')}` : '',
    adjust.trim() ? `Ajustement demandé : ${adjust.trim()}.` : '',
    step.kind === 'acts'
      ? 'Propose 5 à 10 activités. Réponds uniquement avec une ligne par activité, au format « Nom : lieu ».'
      : step.kind === 'pack'
        ? 'Propose notre liste d’affaires. Réponds uniquement avec un objet par ligne, sans titres.'
        : `Réponds uniquement avec ces lignes, au format « Libellé : valeur » :\n${wanted.join('\n')}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export interface TripStats {
  total: number
  trips: number
  countries: { name: string; continent: string; count: number; amount: number }[]
  continents: number
  days: number
  byCategory: Record<CatId, number>
}

export function tripDays(trip: Pick<Trip, 'start' | 'end'>): number {
  const [a, b] = [trip.start, trip.end].map((iso) => {
    const [y, m, d] = iso.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  })
  return Math.round((b - a) / 86400000) + 1
}

export function tripStats(trips: Trip[], expensesOf: (t: Trip) => Expense[]): TripStats {
  const byCategory = { transport: 0, logement: 0, resto: 0, activites: 0, courses: 0, shopping: 0, local: 0 }
  const countries = new Map<string, TripStats['countries'][number]>()
  let total = 0
  for (const t of trips) {
    const ex = expensesOf(t)
    const amount = totalOf(ex)
    total += amount
    for (const e of ex) byCategory[e.cat] += e.amount
    if (!t.country) continue
    const c = countries.get(t.country) ?? { name: t.country, continent: t.continent, count: 0, amount: 0 }
    c.count++
    c.amount += amount
    countries.set(t.country, c)
  }
  return {
    total,
    trips: trips.length,
    countries: [...countries.values()].sort((a, b) => b.amount - a.amount),
    continents: new Set(trips.map((t) => t.continent).filter(Boolean)).size,
    days: sum(trips.filter((t) => !isIdea(t)).map(tripDays)),
    byCategory,
  }
}

const first = (v: string[] | undefined) => v?.[0]

/** Filtres de Discover. « Budget compté » règle l'unité du budget max. */
export function matchesFilters(o: Offer, f: Record<string, string[]>): boolean {
  const budget = first(f.budget)
  if (budget && budget !== 'Sans limite' && o.price != null) {
    const max = Number(budget.replace(/\D/g, ''))
    const price = first(f.per) === 'Par personne' ? o.price / 2 : o.price
    if (price > max) return false
  }
  if (f.zone?.length && !f.zone.some((z) => o.zones.includes(z) || z === 'Monde')) return false
  const duree = first(f.duree)
  if (duree === 'Week-end' && o.nights > 2) return false
  if (duree === '3-4 j' && (o.nights < 2 || o.nights > 4)) return false
  if (duree === 'Une semaine' && (o.nights < 5 || o.nights > 8)) return false
  if (duree === '10 j et plus' && o.nights < 9) return false
  if (f.theme?.length && !f.theme.some((t) => o.themes.includes(t))) return false
  const trajet = first(f.trajet)
  if (trajet && trajet !== 'Peu importe' && o.hours > Number(trajet.replace(/\D/g, ''))) return false
  if (f.mode?.length && !f.mode.includes(o.transport)) return false
  const quand = first(f.quand)
  if (quand && quand !== 'Dates précises' && !o.when.includes(quand)) return false
  if (first(f.visa) === 'Sans visa uniquement' && o.visa) return false
  const meteo = first(f.meteo)
  if (meteo === 'Chaud, + 20 °C' && o.temp < 20) return false
  if (meteo === 'Doux' && (o.temp < 12 || o.temp >= 20)) return false
  return true
}

/** Nombre de filtres actifs (« Budget compté » ne compte pas). */
export const activeFilters = (f: Record<string, string[]>) =>
  Object.entries(f).filter(([id, v]) => id !== 'per' && v.length > 0).length

/** Jours avant le départ (négatif une fois parti). */
export const daysUntil = (trip: Trip, today = new Date()) => daysBetween(today, parseIso(trip.start))
/** Voyage terminé (le retour est passé). */
export const isPast = (trip: Pick<Trip, 'start' | 'end'>, today = new Date()) => !isIdea(trip) && daysBetween(parseIso(trip.end), today) > 0
/** Jour du voyage en cours (1 = jour du départ), ou null hors du voyage. */
export function tripDay(trip: Trip, today = new Date()): number | null {
  const n = daysBetween(parseIso(trip.start), today) + 1
  return n >= 1 && daysBetween(today, parseIso(trip.end)) >= 0 ? n : null
}

/** Prochain voyage (à venir ou en cours), dernier voyage terminé, frise des voyages communs (5 derniers, du plus ancien au plus récent). */
export function selectTrips(trips: Trip[], today: Date) {
  const sorted = [...trips].sort((a, b) => b.start.localeCompare(a.start))
  const dated = sorted.filter((t) => !t.state && !isIdea(t))
  const finished = dated.filter((t) => isPast(t, today))
  const upcoming = dated.filter((t) => !isPast(t, today)).reverse()
  return {
    sorted,
    nextTrip: upcoming[0] as Trip | undefined,
    lastTrip: finished[0] as Trip | undefined,
    friseTrips: finished.filter((t) => t.owner === 'both').slice(0, 5),
  }
}

/** Programme du jour : la ligne « Jour n » de l'étape Itinéraire (jour 1 avant le départ). */
export function onsiteProgram(prep: PrepTrip | undefined, day: number | null): string[] {
  const step = prep?.steps.find((s) => s.id === 'itin')
  const lines = step?.proposals[step.selected] ?? []
  return lines.filter((l) => l.k === `Jour ${day ?? 1}` && l.v).map((l) => l.v)
}

/** Documents renseignés à l'étape Documents. */
export function onsiteDocuments(prep: PrepTrip | undefined): { label: string; value: string }[] {
  const step = prep?.steps.find((s) => s.id === 'docs')
  return (step?.proposals[step.selected] ?? []).filter((l) => l.v).map((l) => ({ label: l.k, value: l.v }))
}

/* ---------- Cycle de vie d'un voyage ---------- */
/** Une idée : un voyage sans dates. */
export const isIdea = (t: Pick<Trip, 'start'>) => !t.start

export function newTrip(id: string, name: string, owner: Owner, start = '', end = '', country = ''): Trip {
  return {
    id, name: name.trim(), owner, start, end,
    country: country.trim(), continent: continentOf(country), memory: '', emoji: '🧳', color: 'honey', rotate: 0,
    total: 0, ideal: 1000, limit: 1400, photos: 0, pins: [], itinerary: [],
  }
}

/** Message d'erreur du formulaire de voyage, ou null si la saisie est valable. */
export function checkTripInput(name: string, start: string, end: string): string | null {
  if (!name.trim()) return 'Indique une destination'
  if (!start !== !end) return 'Indique les deux dates'
  if (end < start) return 'Le retour est avant le départ'
  return null
}

/** Sections de « Nos voyages ». */
export function groupTrips(trips: Trip[], today: Date): Record<'upcoming' | 'ideas' | 'past' | 'shelved', Trip[]> {
  const live = trips.filter((t) => !t.state)
  const byStart = [...live.filter((t) => !isIdea(t))].sort((a, b) => a.start.localeCompare(b.start))
  return {
    upcoming: byStart.filter((t) => !isPast(t, today)),
    ideas: live.filter(isIdea),
    past: byStart.filter((t) => isPast(t, today)).reverse(),
    shelved: trips.filter((t) => t.state),
  }
}

/** Copie d'une préparation sous un autre nom, dates effacées. */
export function duplicatePrep(prep: PrepTrip, id: string, name: string): PrepTrip {
  const copy = structuredClone(prep)
  const dates = copy.steps.find((s) => s.id === 'dates')
  if (dates) {
    dates.proposals.forEach((lines) => lines.forEach((l) => (l.v = '')))
    dates.filled = false
    dates.status = 'todo'
  }
  return { ...copy, id, name }
}

/** Itinéraire affiché sur la fiche : celui du voyage, sinon celui de la préparation. */
export function itineraryOf(trip: Pick<Trip, 'itinerary'>, prep: PrepTrip | undefined): { day: string; text: string }[] {
  if (trip.itinerary.length) return trip.itinerary.map((text, i) => ({ day: `Jour ${i + 1}`, text }))
  const step = prep?.steps.find((s) => s.id === 'itin')
  return (step?.proposals[step.selected] ?? []).filter((l) => l.v).map((l) => ({ day: l.k, text: l.v }))
}

/** Voyage ouvert par « Sur place » : le prochain (ou en cours) que cette personne peut gérer. */
export function onsiteTrip(trips: Trip[], today: Date, me: Person): Trip | undefined {
  return groupTrips(trips, today).upcoming.find((t) => canManage(t, me))
}

/** Libellé d'une ligne ajoutée à la main : un jour de plus dans l'itinéraire. */
export const newLineLabel = (step: StepId, count: number) => `${step === 'itin' ? 'Jour' : 'Ligne'} ${count + 1}`

/** Les voyages enregistrés, plus ceux créés ici que la base n'a pas encore renvoyés. */
export const withPending = (saved: Trip[], pending: Record<string, Trip>) => [
  ...saved,
  ...Object.values(pending).filter((p) => !saved.some((t) => t.id === p.id)),
]

/** Préparation avec laquelle créer le voyage d'une offre ; null s'il existe déjà.
 *  Une préparation d'avant le 2026-12-28 peut être restée sans voyage : on la garde. */
export const offerDraft = (existing: Trip | undefined, stored: PrepTrip | undefined, fresh: PrepTrip) => (existing ? null : (stored ?? fresh))

/** Un voyage se prépare tant qu'il n'est ni mis de côté ni terminé, par qui peut le gérer. */
export const canPrepare = (t: Trip, today: Date, me: Person) => !t.state && !isPast(t, today) && canManage(t, me)

export const canManage = (t: Pick<Trip, 'owner'>, me: Person) => t.owner === 'both' || t.owner === me

/** Copie d'un voyage, sans dates, commun ou perso au choix. */
export const copyTrip = (trip: Trip, id: string, owner: Owner): Trip => newTrip(id, `${trip.name} (copie)`, owner)

/** Noms des catégories, pour parler à Claude et lire sa réponse. */
export const CATEGORY_NAMES: [CatId, string][] = CATEGORIES.map((c) => [c.id, c.name])

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

/** « Transport : environ 1 200 € » → budget de la catégorie. */
function importBudget(step: Step, text: string): Step {
  const budget = { ...step.budget! }
  let found = false
  for (const row of importList(text)) {
    const m = /^([^:]+):(.*)$/.exec(row)
    const cat = m && CATEGORY_NAMES.find(([, name]) => plain(name).startsWith(plain(m[1])))
    if (!m || !cat) continue
    // Le dernier montant en euros est le total (« 3 nuits à 120 €, soit 360 € »).
    const euros = [...m[2].matchAll(/(\d[\d\s.]*)(?:,\d+)?\s*€/g)].pop()?.[1]
    const amount = euros ?? /\d[\d\s.]*/.exec(m[2])?.[0]
    if (!amount) continue
    budget[cat[0]] = Number(amount.replace(/[\s.]/g, ''))
    found = true
  }
  return found ? { ...step, budget, status: step.status === 'ok' ? 'ok' : 'ia', filled: true } : step
}

/** Liste collée : une ligne par élément, sans puces ni numéros. */
export const importList = (text: string) =>
  text.split('\n').map((r) => r.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean)

const CONTINENTS: Record<string, string[]> = {
  Europe: ['france', 'italie', 'espagne', 'portugal', 'royaume-uni', 'angleterre', 'ecosse', 'irlande', 'belgique', 'pays-bas', 'allemagne', 'autriche', 'suisse', 'danemark', 'suede', 'norvege', 'finlande', 'islande', 'grece', 'croatie', 'slovenie', 'pologne', 'tchequie', 'hongrie', 'malte', 'chypre', 'roumanie', 'bulgarie', 'albanie', 'montenegro', 'estonie', 'lettonie', 'lituanie'],
  Amérique: ['etats-unis', 'usa', 'canada', 'mexique', 'bresil', 'argentine', 'chili', 'perou', 'colombie', 'cuba', 'costa rica', 'guadeloupe', 'martinique'],
  Asie: ['japon', 'chine', 'thailande', 'vietnam', 'indonesie', 'inde', 'coree du sud', 'jordanie', 'emirats arabes unis', 'turquie', 'cambodge', 'sri lanka', 'maldives'],
  Afrique: ['maroc', 'tunisie', 'egypte', 'senegal', 'afrique du sud', 'kenya', 'tanzanie', 'cap-vert', 'maurice', 'reunion', 'madagascar'],
  Océanie: ['australie', 'nouvelle-zelande', 'polynesie francaise'],
}
export const continentOf = (country: string) => Object.keys(CONTINENTS).find((c) => CONTINENTS[c].includes(plain(country))) ?? ''

/** Activité ajoutée à la main ou importée : le reste se complète plus tard. */
export const newActivity = (name: string, place = '', day = 0): Activity => ({
  name, place, day, price: '', duration: '', rating: '', status: 0, color: 'mist',
})

export const perDay = (total: number, days: number) => (days > 0 ? Math.round(total / days) : 0)

/** Centre approximatif des pays connus, [longitude, latitude]. */
const COORDS: Record<string, [number, number]> = {
  france: [2.5, 46.6], italie: [12.5, 42.8], espagne: [-3.7, 40.2], portugal: [-8, 39.6], 'royaume-uni': [-2, 53.5], angleterre: [-1.5, 52.5], ecosse: [-4.2, 56.8], irlande: [-8, 53.3], belgique: [4.6, 50.6], 'pays-bas': [5.5, 52.2], allemagne: [10.4, 51.1], autriche: [14.1, 47.6], suisse: [8.2, 46.8], danemark: [9.5, 56], suede: [15, 62], norvege: [9, 61], finlande: [26, 64], islande: [-19, 65], grece: [22, 39], croatie: [16, 45.2], slovenie: [14.8, 46.1], pologne: [19.4, 52], tchequie: [15.5, 49.8], hongrie: [19.5, 47.2], malte: [14.4, 35.9], chypre: [33.2, 35], roumanie: [25, 45.9], bulgarie: [25.3, 42.7], albanie: [20, 41], montenegro: [19.3, 42.8], estonie: [25.5, 58.7], lettonie: [25, 56.9], lituanie: [24, 55.3],
  'etats-unis': [-98, 39], usa: [-98, 39], canada: [-106, 56], mexique: [-102, 23.6], bresil: [-52, -10], argentine: [-64, -35], chili: [-71, -35], perou: [-75, -9], colombie: [-74, 4], cuba: [-79, 21.7], 'costa rica': [-84, 10], guadeloupe: [-61.6, 16.2], martinique: [-61, 14.6],
  japon: [138, 37], chine: [104, 35], thailande: [101, 15], vietnam: [106, 16], indonesie: [118, -2], inde: [79, 22], 'coree du sud': [128, 36], jordanie: [36.5, 31], 'emirats arabes unis': [54, 24], turquie: [35, 39], cambodge: [105, 12.6], 'sri lanka': [80.7, 7.8], maldives: [73.5, 4],
  maroc: [-6, 32], tunisie: [9.5, 34], egypte: [30, 27], senegal: [-14.5, 14.5], 'afrique du sud': [24, -29], kenya: [38, 0], tanzanie: [35, -6], 'cap-vert': [-24, 16], maurice: [57.6, -20.3], reunion: [55.5, -21.1], madagascar: [47, -19],
  australie: [134, -25], 'nouvelle-zelande': [172, -42], 'polynesie francaise': [-149.4, -17.6],
}
export const countryCoord = (country: string) => COORDS[plain(country)] ?? null

/** Les vraies dates du voyage, recopiées dans les lignes de l'étape Dates. */
export function withDates(step: Step, trip: Trip): Step {
  if (!trip.start) return step
  const fr = (iso: string) => iso.split('-').reverse().join('/')
  const values: Record<string, string> = { Aller: fr(trip.start), Retour: fr(trip.end), Durée: `${tripDays(trip)} j` }
  return {
    ...step,
    filled: true,
    status: step.status === 'ok' ? 'ok' : 'wip',
    proposals: step.proposals.map((p) => p.map((l) => (values[l.k] ? { ...l, v: values[l.k] } : l))),
  }
}

/* ---------- Pages du carnet ---------- */
export const pageAt = <T extends { index?: number }>(pages: T[], index: number): T | undefined => pages.find((p) => p.index === index)
/** Numéro libre après la dernière page écrite : n'écrase jamais une page. */
export const nextPageIndex = (pages: { index?: number }[]) => pages.reduce((next, p) => Math.max(next, (p.index ?? -1) + 1), 0)

/* ---------- Souvenir préféré ---------- */
type Remembered = Pick<Trip, 'owner' | 'memory' | 'memories'>

/** Qui a répondu, et ce qui peut se lire : sur un voyage commun, rien avant la réponse des deux. */
export function souvenirs(trip: Remembered) {
  const answers = PERSONS.flatMap((who) => {
    const text = trip.memories?.[who]?.trim()
    return text ? [{ who, text }] : []
  })
  const expected = trip.owner === 'both' ? PERSONS.length : 1
  return { answered: answers.map((a) => a.who), shown: answers.length >= expected ? answers : [] }
}

/** Le souvenir en une ligne pour les listes ; vide tant qu'il n'y a rien à montrer. */
export function memoryLine(trip: Remembered): string {
  const { shown } = souvenirs(trip)
  if (shown.length === 0) return trip.memory
  return shown.length === 1 ? shown[0].text : shown.map((s) => `${nameOf(s.who)} : ${s.text}`).join(' · ')
}

/** Le souvenir se demande une fois parti, à qui gère le voyage. */
export const canRemember = (t: Trip, me: Person, today = new Date()) =>
  !t.state && !isIdea(t) && canManage(t, me) && daysBetween(parseIso(t.start), today) >= 0

/** « Régénérer » ne sert que s'il reste une autre proposition pour une ligne non gardée. */
export const canRegenerate = (step: Step) => step.kind === 'lines' && (step.proposals[step.selected] ?? []).some((l) => !l.locked && l.alts.length > 0)

/** Ce qu'écrit la modification d'une page : le jour d'une note n'est posé qu'une fois. */
export const pagePatch = (page: Pick<NotebookPage, 'day'>, index: number, daily: boolean, patch: Partial<NotebookPage>): Partial<NotebookPage> =>
  daily && page.day === undefined ? { day: index + 1, ...patch } : patch

/** La page où écrire la note du jour. Hors carnet par jour, elle ne réutilise jamais une page écrite à la main. */
export function onsitePage(nb: Notebook, day: number): { daily: boolean; index: number; page: NotebookPage | undefined } {
  const daily = nb.mode === 'daily' || (!nb.mode && nb.pages.length === 0)
  // Une page qui porte ce jour a été écrite pour lui, quel que soit le format d'alors.
  const own = nb.pages.find((p) => p.day === day)
  if (own) return { daily, index: own.index ?? day - 1, page: own }
  const slot = daily ? pageAt(nb.pages, day - 1) : undefined
  if (daily && slot?.day === undefined) return { daily, index: day - 1, page: slot }
  return { daily, index: nextPageIndex(nb.pages), page: undefined }
}
