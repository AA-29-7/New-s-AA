import { describe, expect, it } from 'vitest'
import { move, resolve, toggle } from '../../src/shared/home/layout'

const D = ['recap', 'quest', 'habitudes', 'carnet', 'fact']

describe('disposition de l’accueil', () => {
  it('sans réglage, garde l’ordre d’origine', () => {
    expect(resolve(undefined, D)).toEqual({ order: D, hidden: [], band: [] })
  })
  it('ignore un bloc disparu', () => {
    expect(resolve({ order: ['fact', 'disparu', 'quest', 'recap', 'habitudes', 'carnet'] }, D).order)
      .toEqual(['fact', 'quest', 'recap', 'habitudes', 'carnet'])
  })
  it('glisse un nouveau bloc après son voisin d’origine', () => {
    expect(resolve({ order: ['fact', 'habitudes', 'quest', 'recap'] }, D).order)
      .toEqual(['fact', 'habitudes', 'carnet', 'quest', 'recap'])
    expect(resolve({ order: ['fact', 'quest', 'habitudes', 'carnet'] }, D).order[0]).toBe('recap')
  })
  it('survit à un réglage mal formé', () => {
    expect(resolve({ order: 'x', hidden: [1, 'fact', 'fact'], band: null }, D)).toEqual({ order: D, hidden: ['fact'], band: [] })
    expect(resolve({ order: ['fact', 'fact'] }, D).order.filter((i) => i === 'fact')).toHaveLength(1)
  })
  it('déplace dans les bornes', () => {
    expect(move(D, 'fact', 0)).toEqual(['fact', 'recap', 'quest', 'habitudes', 'carnet'])
    expect(move(D, 'recap', 99).at(-1)).toBe('recap')
    expect(move(D, 'rien', 0)).toEqual(D)
  })
  it('ajoute ou retire d’une liste', () => {
    expect(toggle(['a'], 'a')).toEqual([])
    expect(toggle([], 'a')).toEqual(['a'])
  })
})
