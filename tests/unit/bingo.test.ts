import { describe, expect, it } from 'vitest'
import { DEFAULT_CELLS, FIRST_MONTH, bingoView, cellsFor, isDone, lineCount, toggleCell, winDate, winners } from '../../src/modules/habitudes/bingo'

const done = (cells: number[], date = '2027-01-05') => Object.fromEntries(cells.map((i) => [i, date]))

describe('bingo du mois', () => {
  it('neuf cases proposées', () => {
    expect(DEFAULT_CELLS).toHaveLength(9)
    expect(FIRST_MONTH).toBe('2027-01')
  })
  const view = (y: number, m: number, d: number) => bingoView(new Date(y, m - 1, d))
  it('en décembre 2026, on prépare janvier', () => {
    expect(view(2026, 12, 30)).toEqual({ month: '2027-01', soon: true, next: null })
  })
  it('une grille par mois, la suivante se prépare les 5 derniers jours', () => {
    expect(view(2027, 1, 1)).toEqual({ month: '2027-01', soon: false, next: null })
    expect(view(2027, 1, 26).next).toBeNull()
    expect(view(2027, 1, 27).next).toBe('2027-02')
    expect(view(2027, 2, 1)).toEqual({ month: '2027-02', soon: false, next: null })
    expect(view(2027, 12, 31).next).toBe('2028-01')
  })
  it('chaque mois reprend les défis du précédent', () => {
    const a = { emoji: '🎸', text: 'Jouer' }
    const b = { emoji: '🎨', text: 'Peindre' }
    const grids = [
      { month: '2027-02', cells: { 1: b } },
      { month: '2027-01', cells: { 0: a, 1: a } },
    ]
    expect(cellsFor('2027-01', grids).slice(0, 2)).toEqual([a, a])
    expect(cellsFor('2027-03', grids).slice(0, 2)).toEqual([a, b])
    expect(cellsFor('2027-03', grids)[2]).toEqual(DEFAULT_CELLS[2])
  })
  it('compte les lignes, colonnes et diagonales', () => {
    expect(lineCount(done([0, 1, 2]))).toBe(1)
    expect(lineCount(done([0, 4, 8]))).toBe(1)
    expect(lineCount(done([1, 4, 7, 3, 5]))).toBe(2)
    expect(lineCount(done([0, 1, 5]))).toBe(0)
    expect(lineCount(done([0, 1, 2, 3, 4, 5, 6, 7, 8]))).toBe(8)
  })
  it('une case décochée ne compte plus', () => {
    expect(lineCount({ 0: '2027-01-02', 1: '2027-01-02', 2: '' })).toBe(0)
  })
  it('décocher puis recocher un autre jour garde la date d’origine', () => {
    const off = toggleCell('2027-01-05', '2027-01-20')
    expect(isDone(off)).toBe(false)
    expect(lineCount({ 0: off, 1: '2027-01-02', 2: '2027-01-02' })).toBe(0)
    expect(toggleCell(off, '2027-01-20')).toBe('2027-01-05')
  })
  it('une erreur corrigée le jour même ne laisse pas de date', () => {
    expect(toggleCell('2027-01-05', '2027-01-05')).toBe('')
    expect(toggleCell('', '2027-01-09')).toBe('2027-01-09')
    expect(toggleCell(undefined, '2027-01-09')).toBe('2027-01-09')
  })
  it('la première ligne complétée gagne ; même jour : les deux', () => {
    const early = { 0: '2027-01-02', 1: '2027-01-03', 2: '2027-01-09' }
    expect(winDate(early)).toBe('2027-01-09')
    expect(winners({ alex: early, antoine: done([3, 4, 5], '2027-01-20') })).toEqual(['alex'])
    expect(winners({ alex: done([0, 1, 2]), antoine: done([3, 4, 5]) })).toEqual(['alex', 'antoine'])
    expect(winners({ alex: {}, antoine: done([0, 1]) })).toEqual([])
  })
})
