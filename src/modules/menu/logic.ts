/** Logique du Menu : pure, sans React ni Firebase. Chargée aussi par Node (scripts/menu-sync.mjs). */

/** Minuscules, sans accents ; « œ » développé. */
export const fold = (s: string) =>
  s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, "'").trim()

const singular = (w: string) => (w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w)
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean).map(singular)

export function weekStart(d: Date): string {
  return isoDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)))
}

export function weekDays(start: string): string[] {
  const [y, m, d] = start.split('-').map(Number)
  return Array.from({ length: 7 }, (_, i) => isoDay(new Date(y, m - 1, d + i)))
}

function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Les ingrédients qui contiennent un mot à éviter (mot entier, pas un morceau de mot). */
export function excluded(ingredients: string[], exclude: string[]): string[] {
  const bans = exclude.map((e) => words(e).join(' ')).filter(Boolean)
  return ingredients.filter((line) => {
    const hay = ` ${words(line).join(' ')} `
    return bans.some((ban) => hay.includes(` ${ban} `))
  })
}

const UNIT =
  '(?:kg|g|mg|litres?|l|ml|cl|c\\. ?à ?(?:soupe|café|s\\.?|c\\.?)|cuill[eè]res? à (?:soupe|café)|cas|cac|pincées?|gousses?|tranches?|boîtes?|sachets?|bottes?|brins?)'
const LINE = new RegExp(`^(\\d+(?:[.,/]\\d+)?(?:\\s*${UNIT}(?![\\p{L}]))?)\\s*(?:de |d'|d’)?(.+)$`, 'iu')

/** « 200 g de riz » → quantité « 200 g », nom « riz ». La clé regroupe singulier et pluriel. */
export function parseLine(line: string): { qty: string; name: string; key: string } {
  const text = line.trim()
  const m = LINE.exec(text)
  const [qty, name] = m ? [m[1].trim(), m[2].trim()] : ['', text]
  return { qty, name, key: words(name).join('-') }
}

export interface ShoppingLine {
  /** Identifiant du document qui porte la coche (créé à la première coche). */
  id: string
  key: string
  name: string
  qty: string[]
  checked: boolean
  manual: boolean
}

export function shoppingList(
  meals: { date: string; recipeId: string | null }[],
  recipes: { id: string; ingredients: string[] }[],
  items: { id: string; week: string; key: string; name: string; checked: boolean; manual: boolean }[],
  week: string,
): ShoppingLine[] {
  const days = new Set(weekDays(week))
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const lines = new Map<string, ShoppingLine>()
  for (const meal of [...meals].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!days.has(meal.date) || !meal.recipeId) continue
    for (const raw of byId.get(meal.recipeId)?.ingredients ?? []) {
      const { qty, name, key } = parseLine(raw)
      if (!key) continue
      const line = lines.get(key) ?? { id: `${week}_${key}`, key, name, qty: [], checked: false, manual: false }
      if (qty) line.qty.push(qty)
      lines.set(key, line)
    }
  }
  const manual: ShoppingLine[] = []
  for (const item of items) {
    if (item.week !== week) continue
    if (item.manual) manual.push({ id: item.id, key: item.key, name: item.name, qty: [], checked: item.checked, manual: true })
    else {
      const line = lines.get(item.key)
      if (line) line.checked = item.checked
    }
  }
  return [...[...lines.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr')), ...manual]
}

export const score = (votes: Partial<Record<string, number>> = {}) => Object.values(votes).reduce<number>((s, v) => s + (v ?? 0), 0)

/**
 * Idées à proposer : ni traitées, ni contenant un ingrédient à éviter. Classées selon les ingrédients
 * des recettes aimées ou pas, de ce qui a été cuisiné, et de la semaine en cours (moins de gaspillage).
 */
export function rankIdeas<T extends { ingredients: string[]; status: string; foundAt: number }>(
  ideas: T[],
  recipes: { id: string; ingredients: string[]; votes?: Partial<Record<string, number>> }[],
  meals: { date: string; recipeId: string | null }[],
  week: string,
  exclude: string[],
): T[] {
  const weight = new Map<string, number>()
  const add = (ingredients: string[], w: number) => {
    for (const key of new Set(ingredients.map((i) => parseLine(i).key))) weight.set(key, (weight.get(key) ?? 0) + w)
  }
  const byId = new Map(recipes.map((r) => [r.id, r]))
  for (const r of recipes) add(r.ingredients, score(r.votes))
  const days = new Set(weekDays(week))
  for (const meal of meals) {
    const r = meal.recipeId ? byId.get(meal.recipeId) : undefined
    if (r) add(r.ingredients, days.has(meal.date) ? 2 : 0.25)
  }
  const value = (i: T) =>
    i.ingredients.reduce((s, line) => s + (weight.get(parseLine(line).key) ?? 0), 0) / Math.max(1, i.ingredients.length)
  return ideas
    .filter((i) => i.status === 'new' && !excluded(i.ingredients, exclude).length)
    .sort((a, b) => value(b) - value(a) || b.foundAt - a.foundAt)
}

/** Seuls les liens `https` sont gardés. */
export function safeLink(s: unknown): string {
  const text = typeof s === 'string' ? s.trim() : ''
  try {
    return new URL(text).protocol === 'https:' ? text : ''
  } catch {
    return ''
  }
}

/** Lien donné par une personne : `http` passe en `https` au lieu d'être effacé. */
export const typedLink = (s: string) => safeLink(s.trim().replace(/^http:/i, 'https:'))

/** Partage reçu : `lien` (raccourci iPhone) ou adresse noyée dans `texte` (Android). */
export function linkFromShare(params: URLSearchParams): { link: string; name: string } {
  const found = [params.get('lien'), params.get('texte')]
    .map((v) => typedLink(/https?:\/\/\S+/i.exec(v ?? '')?.[0] ?? ''))
    .find(Boolean)
  return { link: found ?? '', name: (params.get('nom') ?? params.get('titre') ?? '').trim() }
}

/** Légende collée → une ligne par ingrédient, sans puces, émojis ni mots-dièse. */
export function cleanLegend(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/^[^\p{L}\p{N}½¼¾]+/u, '').trim())
    .filter(Boolean)
}
