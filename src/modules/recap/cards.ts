import { isoDate, monthName, parseIso, capitalize } from '../../shared/lib/dates'
import { PERSONS, nameOf, otherOf, type Person } from '../../shared/people'
import { OUTCOME_LABEL, type QuestBook } from '../../shared/quest/quest'
import type { StickerColor } from '../../shared/ui'
import { eur } from '../carnet/logic'
import type { Expense, Trip } from '../carnet/types'
import type { Cell, Done } from '../habitudes/bingo'
import type { Habit, History } from '../habitudes/types'
import type { WithId } from '../../lib/data'
import type { Meal, Recipe } from '../menu/types'
import { bingoOf, bingosOfYear, questOf, questsOfYear, type BingoSheet } from './games'
import { duel, monthsOf, personHabits, teamHabits } from './habits'
import { mealsOf, outingsOf } from './outings'
import { label, type Period } from './period'

/** Des données aux cartes du récap. Une carte sans donnée n'existe pas. */
export interface RecapInput {
  habits: Habit[]
  history: History
  trips: Trip[]
  expensesOf: (t: Trip) => Expense[]
  meals: Pick<Meal, 'date' | 'recipeId' | 'text'>[]
  recipes: Pick<WithId<Recipe>, 'id' | 'name'>[]
  quests: QuestBook
  bingos: BingoSheet[]
}

export type Visual =
  | { type: 'list'; rows: { label: string; value: string }[] }
  | { type: 'bingo'; cells: Cell[]; done: Record<Person, Done> }
  | { type: 'photos'; trips: { id: string; name: string; cover?: string | null }[] }

export interface Card {
  id: string
  chapter: 'intro' | 'moi' | 'autre' | 'nous' | 'fin' | 'vide'
  person?: Person
  emoji: string
  color: StickerColor
  title: string
  big?: string
  text?: string
  visual?: Visual
}

const pct = (r: number) => `${Math.round(r * 100)} %`
const s = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`
const list = (rows: { label: string; value: string }[]): Visual => ({ type: 'list', rows })
const monthLabel = (p: Period) => capitalize(monthName(parseIso(p.from)))

const habitLine = (r: number) =>
  r >= 0.9 ? 'Presque indécent de régularité.' : r >= 0.6 ? 'Solide, avec deux ou trois excuses.' : r >= 0.3 ? 'Il y a eu des jours canapé.' : 'On va dire que c’était l’échauffement.'
const tripLine = (days: number) => (days >= 10 ? 'La valise n’a pas eu le temps de refroidir.' : days >= 4 ? 'De quoi changer d’air.' : 'Une petite échappée.')

/** Le mois au meilleur taux, ou null. */
function bestMonth(period: Period, today: Date, rate: (m: Period) => number | null) {
  const rated = monthsOf(period, today)
    .map((m) => ({ m, r: rate(m) }))
    .filter((x): x is { m: Period; r: number } => !!x.r)
  return rated.sort((a, b) => b.r - a.r)[0] ?? null
}

function personCards(input: RecapInput, p: Person, chapter: 'moi' | 'autre', period: Period, today: Date): Card[] {
  const out: Card[] = []
  const year = period.kind === 'year'
  const current = isoDate(today).slice(0, 7)
  const add = (kind: string, card: Omit<Card, 'id' | 'chapter' | 'person'>) => out.push({ id: `${chapter}-${kind}`, chapter, person: p, ...card })

  const h = personHabits(input.habits, input.history, p, period, today)
  if (h.counted || h.points || h.goals.length) {
    add('habits', {
      emoji: '💪',
      color: 'sage',
      title: `${nameOf(p)} · habitudes`,
      big: h.rate == null ? `${h.points} pts` : pct(h.rate),
      text: h.rate == null ? 'Les objectifs avancent.' : habitLine(h.rate),
      visual: list([
        ...(h.bestRun ? [{ label: 'Meilleure série', value: `${s(h.bestRun.length, h.bestRun.weekly ? 'semaine' : 'jour')} d’affilée` }] : []),
        ...(h.best ? [{ label: 'La mieux tenue', value: `${h.best.emoji} ${h.best.nom} · ${pct(h.best.rate)}` }] : []),
        ...(h.worst ? [{ label: 'Celle qui a souffert', value: `${h.worst.emoji} ${h.worst.nom} · ${pct(h.worst.rate)}` }] : []),
        { label: 'Points gagnés', value: String(h.points) },
        ...h.goals.map((g) => ({ label: `${g.emoji} ${g.nom}`, value: `+${g.added} ${g.unite}`.trim() })),
      ]),
    })
  }
  if (year) {
    const best = bestMonth(period, today, (m) => personHabits(input.habits, input.history, p, m, today).rate)
    if (best) add('best-month', { emoji: '🏅', color: 'honey', title: `${nameOf(p)} · meilleur mois`, big: monthLabel(best.m), text: `${pct(best.r)} de réussite.` })
  }

  const questDays = monthsOf(period, today).reduce((n, m) => n + (questOf(input.quests, m.key, current)?.days[p] ?? 0), 0)
  if (questDays) add('quest', { emoji: '🗺️', color: 'peach', title: `${nameOf(p)} · quête`, big: s(questDays, 'jour'), text: 'cochés sur le défi.' })

  const bingo = year ? bingosOfYear(period.key, input.bingos) : bingoOf(period.key, input.bingos)
  if (bingo && bingo.count[p]) {
    add('bingo', {
      emoji: '🎯',
      color: 'coral',
      title: `${nameOf(p)} · bingo`,
      big: year ? s(bingo.count[p], 'case') : `${bingo.count[p]}/9`,
      text: `${s(bingo.lines[p], 'ligne')} ${bingo.lines[p] > 1 ? 'complètes' : 'complète'}.`,
    })
  }

  const trips = outingsOf(input.trips, input.expensesOf, p, period, today)
  if (trips.list.length) {
    add('trips', {
      emoji: '🧳',
      color: 'mist',
      title: `${nameOf(p)} en solo`,
      big: s(trips.days, 'jour'),
      text: tripLine(trips.days),
      visual: list(trips.list.map((o) => ({ label: `${o.trip.emoji} ${o.trip.name}`, value: s(o.days, 'jour') }))),
    })
  }
  return out
}

function sharedCards(input: RecapInput, period: Period, today: Date): Card[] {
  const out: Card[] = []
  const year = period.kind === 'year'
  const current = isoDate(today).slice(0, 7)
  const add = (kind: string, card: Omit<Card, 'id' | 'chapter'>) => out.push({ id: `nous-${kind}`, chapter: 'nous', ...card })
  const rates = (m: Period) => ({
    alex: personHabits(input.habits, input.history, 'alex', m, today).rate,
    antoine: personHabits(input.habits, input.history, 'antoine', m, today).rate,
  })
  const who = (w: Person | 'tie' | null) => (w == null ? '—' : w === 'tie' ? 'Égalité' : nameOf(w))

  const team = teamHabits(input.habits, input.history, period, today)
  if (team.counted || team.points) {
    add('habits', { emoji: '🤝', color: 'sage', title: 'Vos habitudes à deux', big: `${team.points} pts`, text: team.counted ? `${s(team.done, 'réussite')} sur ${team.counted}.` : 'Vos objectifs à deux avancent.' })
  }
  if (year) {
    const best = bestMonth(period, today, (m) => teamHabits(input.habits, input.history, m, today).rate)
    if (best) add('best-month', { emoji: '🏅', color: 'honey', title: 'Votre meilleur mois', big: monthLabel(best.m), text: `${pct(best.r)} de réussite à deux.` })
  }

  const all = rates(period)
  const winner = duel(all)
  if (winner) {
    const rows = year
      ? monthsOf(period, today)
          .map((m) => ({ label: monthLabel(m), value: duel(rates(m)) }))
          .filter((r) => r.value)
          .map((r) => ({ label: r.label, value: who(r.value) }))
      : PERSONS.map((p) => ({ label: nameOf(p), value: pct(all[p]!) }))
    add('duel', {
      emoji: '⚔️',
      color: 'rose',
      title: 'Le duel',
      big: who(winner),
      text: winner === 'tie' ? 'Personne ne pourra se vanter.' : `${nameOf(otherOf(winner))} réclame la revanche.`,
      visual: list(rows),
    })
  }

  if (year) {
    const q = questsOfYear(input.quests, period.key, current)
    if (q.launched) add('quest', { emoji: '🗺️', color: 'peach', title: 'Vos quêtes', big: `${q.done}/${q.launched}`, text: 'réussies sur les quêtes lancées.' })
    const b = bingosOfYear(period.key, input.bingos)
    if (b) {
      add('bingo', {
        emoji: '🎯',
        color: 'coral',
        title: 'Vos bingos',
        text: 'Cases, lignes et premières lignes gagnées.',
        visual: list(PERSONS.map((p) => ({ label: nameOf(p), value: `${s(b.count[p], 'case')} · ${s(b.lines[p], 'ligne')} · ${b.firsts[p]} 🏆` }))),
      })
    }
  } else {
    const q = questOf(input.quests, period.key, current)
    if (q) {
      add('quest', {
        emoji: q.emoji,
        color: 'peach',
        title: `La quête : ${q.title}`,
        big: OUTCOME_LABEL[q.outcome],
        visual: list(PERSONS.map((p) => ({ label: nameOf(p), value: s(q.days[p], 'jour') }))),
      })
    }
    const b = bingoOf(period.key, input.bingos)
    if (b) {
      add('bingo', {
        emoji: '🎯',
        color: 'coral',
        title: 'Le bingo du mois',
        text: b.winners.length ? `🏆 Première ligne : ${b.winners.map(nameOf).join(' et ')}.` : 'Pas de ligne complète, la grille résiste.',
        visual: { type: 'bingo', cells: b.cells, done: b.done },
      })
    }
  }

  const trips = outingsOf(input.trips, input.expensesOf, 'both', period, today)
  if (trips.list.length) {
    const facts = [
      year ? [s(trips.list.length, 'voyage'), trips.countries.join(', ')].filter(Boolean).join(' · ') : trips.list.map((o) => o.trip.name).join(', '),
      ...(year && trips.longest ? [`Le plus long : ${trips.longest.trip.name}`] : []),
      ...(trips.spent ? [`${eur(trips.spent)} dépensés`] : []),
    ]
    add('trips', {
      emoji: '🌍',
      color: 'honey',
      title: 'Partis à deux',
      big: s(trips.days, 'jour'),
      text: facts.join(' · '),
      visual: { type: 'photos', trips: (year ? trips.list : trips.list.slice(0, 2)).map((o) => ({ id: o.trip.id, name: o.trip.name, cover: o.trip.cover })) },
    })
  }

  const menu = mealsOf(input.meals, input.recipes, period, today)
  if (menu.count) {
    add('menu', {
      emoji: '🍽️',
      color: 'mint',
      title: 'À table',
      big: String(menu.count),
      text: menu.count === 1 ? 'repas prévu.' : menu.top[0] ? `repas prévus. ${menu.top[0].name} ${menu.top[0].times} fois, on en parle ?` : 'repas prévus, sans jamais vous répéter.',
      visual: menu.top.length ? list(menu.top.map((d) => ({ label: d.name, value: `${d.times} fois` }))) : undefined,
    })
  }
  return out
}

export function buildCards(input: RecapInput, me: Person, period: Period, today: Date): Card[] {
  const body = [
    ...personCards(input, me, 'moi', period, today),
    ...personCards(input, otherOf(me), 'autre', period, today),
    ...sharedCards(input, period, today),
  ]
  if (!body.length) {
    return [{ id: 'vide', chapter: 'vide', emoji: '🫥', color: 'mist', title: label(period), text: 'Rien à raconter pour l’instant.' }]
  }
  const points = PERSONS.reduce((n, p) => n + personHabits(input.habits, input.history, p, period, today).points, teamHabits(input.habits, input.history, period, today).points)
  return [
    { id: 'intro', chapter: 'intro', emoji: '🎁', color: 'lavender', title: label(period), text: isoDate(today) < period.to ? 'Votre récap, jusqu’ici.' : 'Votre récap.' },
    ...body,
    {
      id: 'fin',
      chapter: 'fin',
      emoji: '📸',
      color: 'honey',
      title: `${label(period)} en trois chiffres`,
      text: 'À garder en capture d’écran.',
      visual: list([
        { label: 'Points gagnés', value: String(points) },
        { label: 'Jours partis à deux', value: String(outingsOf(input.trips, input.expensesOf, 'both', period, today).days) },
        { label: 'Repas prévus', value: String(mealsOf(input.meals, input.recipes, period, today).count) },
      ]),
    },
  ]
}
