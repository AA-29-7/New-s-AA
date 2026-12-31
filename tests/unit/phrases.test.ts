import { describe, expect, it } from 'vitest'
import { lineOfDay, sortPhrases, type Turn } from '../../src/shared/phrases/logic'

const quotes: [string, string][] = [['q0', 'A'], ['q1', 'B'], ['q2', 'C']]
const own = ['a', 'b', 'c']

const p = (t: string, n: number) => ({ id: t, text: t, createdAt: String(n) })
const list = [p('a', 1), p('b', 2), p('c', 3)]

/** Ouvre l'appli les jours donnés, en gardant le tour d'un jour à l'autre. */
function open(days: number[], phrases: (day: number) => ReturnType<typeof p>[]) {
  let turn: Turn | undefined
  return days.map((d) => {
    const r = lineOfDay(d, phrases(d), quotes, turn)
    turn = r.turn ?? turn
    return r.line.text
  })
}

describe('ligne du jour', () => {
  it('sans phrase : les citations seules', () => {
    expect(open([0, 1, 4], () => [])).toEqual(['q0', 'q1', 'q1'])
    expect(lineOfDay(1, [], quotes).line.author).toBe('B')
  })
  it('deux jours sur trois mes phrases à tour de rôle, le troisième une citation', () => {
    expect(open([0, 1, 2, 3, 4, 5], () => list)).toEqual(['a', 'b', 'q0', 'c', 'a', 'q1'])
    expect(lineOfDay(0, list, quotes).line).toEqual({ text: 'a' })
  })
  it('un jour sans ouvrir l’appli ne saute aucune phrase', () => {
    expect(open([0, 4, 9], () => list)).toEqual(['a', 'b', 'c'])
  })
  it('ajouter ne change pas la phrase du jour et la nouvelle passe à son tour', () => {
    const grown = [...list, p('d', 4)]
    const first = lineOfDay(1, list, quotes, { day: 0, after: '1' })
    expect(lineOfDay(1, grown, quotes, first.turn).line.text).toBe('b')
    expect(open([0, 1, 3, 4], (d) => (d < 3 ? list : grown))).toEqual(['a', 'b', 'c', 'd'])
  })
  it('supprimer garde la phrase du jour ; si c’est elle, on passe à la suivante', () => {
    const turn = { day: 1, after: '2' }
    expect(lineOfDay(1, [list[1], list[2]], quotes, turn).line.text).toBe('b')
    expect(lineOfDay(1, [list[0], list[2]], quotes, turn).line.text).toBe('c')
    expect(lineOfDay(3, [list[0], list[1]], quotes, turn).line.text).toBe('a')
  })
  it('un appareil en retard d’un jour ne fait pas reculer le tour', () => {
    const r = lineOfDay(1, list, quotes, { day: 3, after: '2' })
    expect(r.line.text).toBe('b')
    expect(r.turn).toBeUndefined()
    expect(lineOfDay(1, [list[0], list[2]], quotes, { day: 3, after: '2' }).turn).toBeUndefined()
  })
  it('trie par date d’ajout et écarte un document sans texte', () => {
    const items = [{ id: '2', text: 'deux', createdAt: '2' }, { id: 'x', createdAt: '0' } as never, { id: '1', text: 'un', createdAt: '1' }]
    expect(sortPhrases(items).map((p) => p.id)).toEqual(['1', '2'])
  })
})
