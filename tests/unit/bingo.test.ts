import { describe, expect, it } from 'vitest'
import { BINGO_MONTH, DEFAULT_CELLS, bingoPhase, isDone, lineCount, toggleCell, winDate, winners } from '../../src/modules/habitudes/bingo'

const done = (cells: number[], date = '2027-01-05') => Object.fromEntries(cells.map((i) => [i, date]))

describe('bingo de janvier', () => {
  it('neuf cases proposées', () => {
    expect(DEFAULT_CELLS).toHaveLength(9)
    expect(BINGO_MONTH).toBe('2027-01')
  })
  it('se prépare en décembre, se joue en janvier, disparaît ensuite', () => {
    const phase = (y: number, m: number, d: number) => bingoPhase(new Date(y, m - 1, d))
    expect([phase(2026, 12, 30), phase(2027, 1, 1), phase(2027, 1, 31), phase(2027, 2, 1)])
      .toEqual(['soon', 'on', 'on', 'over'])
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
