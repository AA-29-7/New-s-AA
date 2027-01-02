/** Vision 2027 : avancement, points, niveaux et import. Fonctions pures. */
import { daysBetween, parseIso } from '../../shared/lib/dates'

export type VisionStep = { text: string; done: boolean; doneOn?: string; removed?: boolean }

export type Link = { kind: 'habit' | 'trip'; id: string }

export type Objective = {
  id: string
  name: string
  domain: string
  when: string
  active: boolean
  order: number
  steps: Record<string, VisionStep>
  reward: string
  /** La « scène finale » : ce qui marque l'objectif atteint. */
  boss?: string
  link?: Link | null
  finished?: boolean
  /** Dernier jour où quelque chose a avancé (ou création). */
  touchedOn: string
}

/** Ce qu'apporte un lien : la barre, les étapes franchies et les habitudes cochées. */
export type Linked = { done: number; total: number; steps: number; habitChecks: number; lastOn?: string }

export const POINTS = { step: 20, habit: 5, finished: 100 }
export const LEVELS = [0, 200, 500, 900, 1400]
export const LEVEL_NAMES = ['Figurante', 'Second rôle', 'Premier rôle', 'Tête d’affiche', 'Palme d’or']
export const MAX_ACTIVE = 3
export const STALL_DAYS = 14
/** Les coches d'habitudes antérieures ne rapportent rien. */
export const COUNT_FROM = '2027-01-01'

export const liveSteps = (o: Objective): [string, VisionStep][] =>
  Object.entries(o.steps ?? {})
    .filter(([, s]) => s.text && !s.removed)
    .sort(([a], [b]) => a.localeCompare(b))

export function progress(o: Objective, linked?: Linked) {
  const own = liveSteps(o)
  const done = linked ? linked.done : own.filter(([, s]) => s.done).length
  const total = linked ? linked.total : own.length
  return { done, total, ratio: total > 0 ? Math.min(1, done / total) : 0 }
}

export const nextSteps = (o: Objective, count = 4) => liveSteps(o).filter(([, s]) => !s.done).slice(0, count)

export function points(items: { o: Objective; linked?: Linked }[]): number {
  return items.reduce((sum, { o, linked }) => {
    const steps = linked ? linked.steps : progress(o).done
    return sum + steps * POINTS.step + (linked?.habitChecks ?? 0) * POINTS.habit + (o.finished ? POINTS.finished : 0)
  }, 0)
}

export function levelOf(total: number): { index: number; next?: number } {
  const index = LEVELS.filter((l) => total >= l).length - 1
  return { index, next: LEVELS[index + 1] }
}

/** `lastOn` : dernière avancée côté lien, quand l'objectif est suivi ailleurs. */
export const stalled = (o: Objective, today: string, lastOn = '') =>
  !o.finished && daysBetween(parseIso(lastOn > o.touchedOn ? lastOn : o.touchedOn), parseIso(today)) >= STALL_DAYS

export const canActivate = (all: Objective[]) => all.filter((o) => o.active && !o.finished).length < MAX_ACTIVE

export type ImportedObjective = { name: string; domain: string; when: string; active: boolean; steps: string[]; boss?: string }
export type Imported = { words: string[]; objectives: ImportedObjective[] }

const key = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

const unique = <T>(items: T[], of: (t: T) => string, seen = new Set<string>()) =>
  items.filter((t) => !seen.has(key(of(t))) && !!seen.add(key(of(t))))

/** `Mots: a, b` ; `# Nom | Domaine | date` (`#*` : en cours) ; `= scène finale` ; `- étape`. Le reste est ignoré. */
export function parseImport(text: string): Imported {
  const words: string[] = []
  const objectives: ImportedObjective[] = []
  for (const line of text.split('\n').map((l) => l.trim())) {
    const head = /^#(\*?)\s*(.+)$/.exec(line)
    const list = /^mots\s*:(.*)$/i.exec(line)
    if (list) words.push(...list[1].split(',').map((w) => w.trim()).filter(Boolean))
    else if (head) {
      const [name = '', domain = '', when = ''] = head[2].split('|').map((s) => s.trim())
      if (name) objectives.push({ name, domain, when, active: head[1] === '*', steps: [] })
    } else if (line.startsWith('=')) {
      const last = objectives.at(-1)
      if (last && line.slice(1).trim()) last.boss = line.slice(1).trim()
    } else if (/^[-•]/.test(line)) {
      const step = line.slice(1).trim()
      if (step) objectives.at(-1)?.steps.push(step)
    }
  }
  return { words: unique(words, (w) => w), objectives }
}

/** Ce que l'import ajoute : les mots complétés, et les seuls objectifs nouveaux. */
export function mergeImport(words: string[], names: string[], activeCount: number, parsed: Imported): Imported {
  let active = activeCount
  const fresh = unique(parsed.objectives, (o) => o.name, new Set(names.map(key)))
  return {
    words: unique([...words, ...parsed.words], (w) => w),
    objectives: fresh.map((o) => {
      const on = o.active && active < MAX_ACTIVE
      if (on) active++
      return { ...o, active: on }
    }),
  }
}

/** Objectifs déjà là, sans scène finale, que le texte permet de compléter. */
export const missingBosses = (existing: Objective[], parsed: Imported) =>
  existing.flatMap((o) => {
    const boss = parsed.objectives.find((p) => p.boss && key(p.name) === key(o.name))?.boss
    return !o.boss && boss ? [{ id: o.id, boss }] : []
  })

/** Mots génériques proposés à toucher ; les mots déjà choisis ne sont pas reproposés. */
const SUGGESTIONS = [
  'Audace', 'Joie', 'Douceur', 'Confiance', 'Énergie', 'Gratitude', 'Équilibre', 'Curieuse', 'Rayonnante', 'Ancrée',
  'Courage', 'Légèreté', 'Patience', 'Santé', 'Force', 'Présente', 'Créative', 'Généreuse', 'Élan', 'Liberté',
  'Harmonie', 'Rire', 'Nature', 'Famille', 'Amitié', 'Amour', 'Aventure', 'Apprendre', 'Oser', 'Savourer',
]

export const suggestions = (words: string[]) => {
  const chosen = new Set(words.map((w) => w.toLowerCase()))
  return SUGGESTIONS.filter((w) => !chosen.has(w.toLowerCase()))
}
