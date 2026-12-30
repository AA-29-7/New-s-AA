import { PERSONS, type Person } from '../../shared/people'
import { outcomeOf, type QuestBook, type QuestOutcome } from '../../shared/quest/quest'
import { FIRST_MONTH, cellsFor, isDone, lineCount, winners, type Cell, type Done } from '../habitudes/bingo'

/** Quête et bingo d'un mois ou d'une année. */
export function questOf(book: QuestBook, month: string, current: string) {
  const q = book[month]
  if (!q || q.status !== 'accepted') return null
  const days: Record<Person, number> = { alex: q.checks.alex.length, antoine: q.checks.antoine.length }
  return { emoji: q.challenge.emoji, title: q.challenge.title, outcome: outcomeOf(q, current) as QuestOutcome, days }
}

export function questsOfYear(book: QuestBook, year: string, current: string) {
  const list = Object.keys(book)
    .filter((m) => m.startsWith(year))
    .map((m) => questOf(book, m, current))
    .filter((q) => q !== null)
  return { launched: list.length, done: list.filter((q) => q.outcome === 'done').length }
}

export interface BingoSheet {
  month: string
  /** null : la grille commune. */
  person: Person | null
  cells?: Record<string, Cell>
  done?: Done
}

const per = <T>(value: (p: Person) => T): Record<Person, T> => ({ alex: value('alex'), antoine: value('antoine') })

export function bingoOf(month: string, sheets: BingoSheet[]) {
  if (month < FIRST_MONTH) return null
  const done = per<Done>((p) => sheets.find((s) => s.month === month && s.person === p)?.done ?? {})
  const count = per((p) => Object.values(done[p]).filter(isDone).length)
  if (PERSONS.every((p) => count[p] === 0)) return null
  return {
    cells: cellsFor(month, sheets.filter((s) => s.person === null)),
    done,
    count,
    lines: per((p) => lineCount(done[p])),
    winners: winners(done),
  }
}

export function bingosOfYear(year: string, sheets: BingoSheet[]) {
  const list = [...new Set(sheets.map((s) => s.month))]
    .filter((m) => m.startsWith(year))
    .map((m) => bingoOf(m, sheets))
    .filter((b) => b !== null)
  if (!list.length) return null
  return {
    count: per((p) => list.reduce((n, b) => n + b.count[p], 0)),
    lines: per((p) => list.reduce((n, b) => n + b.lines[p], 0)),
    firsts: per((p) => list.filter((b) => b.winners.includes(p)).length),
  }
}
