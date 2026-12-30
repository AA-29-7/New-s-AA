import { describe, expect, it } from 'vitest'
import { ASSORTED, BACKGROUNDS, DEFAULT_COLOR, SURPRISES } from '../../src/shared/deco/palette'
import { autoBg, bgOf, colorOf, contrast, easter, offered, personShades } from '../../src/shared/deco/logic'
import { isoDate } from '../../src/shared/lib/dates'

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d)
const all = [...ASSORTED.alex, ...ASSORTED.antoine, ...SURPRISES.flat()]

describe('palettes', () => {
  it('toutes les teintes sont lisibles', () => {
    for (const { name, hex } of all) {
      expect(contrast(hex, '#ffffff'), name).toBeGreaterThanOrEqual(4.5)
      for (const theme of ['light', 'dark'] as const) {
        const s = personShades(hex, theme)
        expect(contrast(s.ink, s.tint), `${name} ${theme}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
  it('les assorties ne heurtent pas la couleur par défaut de l’autre', () => {
    expect(offered(ASSORTED.alex, DEFAULT_COLOR.antoine)).toHaveLength(4)
    expect(offered(ASSORTED.antoine, DEFAULT_COLOR.alex)).toHaveLength(4)
  })
  it('une teinte proche de l’autre est écartée', () => {
    expect(offered([{ name: 'x', hex: '#8b5b8d' }], '#8a5a8c')).toEqual([])
  })
  it('tous les fonds ont un identifiant unique', () => {
    expect(new Set(BACKGROUNDS.map((b) => b.id)).size).toBe(BACKGROUNDS.length)
  })
})

describe('choix', () => {
  const d = day(2027, 6, 1)
  it('mon choix reste si l’autre s’en approche', () => {
    expect(colorOf({ color: '#8a5a8c' }, 'alex')).toBe('#8a5a8c')
  })
  it('revient au défaut sur une valeur inconnue', () => {
    expect(colorOf({ color: 'rouge' }, 'alex')).toBe('#b8434f')
    expect(bgOf({ bg: 'disparu' }, d).id).toBe('cachemire')
    expect(bgOf(undefined, d).id).toBe('cachemire')
  })
  it('suit le calendrier', () => {
    expect(isoDate(easter(2027))).toBe('2027-03-28')
    const cases: [Date, string][] = [
      [day(2026, 12, 26), 'noel'], [day(2026, 12, 27), 'nouvelan'], [day(2027, 1, 2), 'nouvelan'],
      [day(2027, 1, 3), 'hiver'], [day(2027, 3, 21), 'paques'], [day(2027, 3, 30), 'printemps'],
      [day(2027, 10, 31), 'halloween'], [day(2027, 11, 1), 'automne'],
    ]
    for (const [date, id] of cases) expect(autoBg(date), isoDate(date)).toBe(id)
  })
  it('l’automatique l’emporte sur le choix manuel', () => {
    expect(bgOf({ bg: 'sauge', auto: true }, day(2026, 12, 10)).id).toBe('noel')
  })
})
