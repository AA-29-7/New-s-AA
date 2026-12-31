import { describe, expect, it } from 'vitest'
import { lineOfDay, sortPhrases } from '../../src/shared/phrases/logic'

const quotes: [string, string][] = [['q0', 'A'], ['q1', 'B'], ['q2', 'C']]
const own = ['a', 'b', 'c']

describe('ligne du jour', () => {
  it('sans phrase : les citations seules', () => {
    expect([0, 1, 4].map((d) => lineOfDay(d, [], quotes).text)).toEqual(['q0', 'q1', 'q1'])
    expect(lineOfDay(1, [], quotes).author).toBe('B')
  })
  it('deux jours sur trois, mes phrases à tour de rôle, sans auteur', () => {
    expect([0, 1, 3, 4].map((d) => lineOfDay(d, own, quotes))).toEqual([{ text: 'a' }, { text: 'b' }, { text: 'c' }, { text: 'a' }])
  })
  it('le troisième jour, une citation', () => {
    expect([2, 5, 8, 11].map((d) => lineOfDay(d, own, quotes).text)).toEqual(['q0', 'q1', 'q2', 'q0'])
  })
  it('trie par date d’ajout et écarte un document sans texte', () => {
    const items = [{ id: '2', text: 'deux', createdAt: '2' }, { id: 'x', createdAt: '0' } as never, { id: '1', text: 'un', createdAt: '1' }]
    expect(sortPhrases(items).map((p) => p.id)).toEqual(['1', '2'])
  })
})
