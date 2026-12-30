import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSORTED, BACKGROUNDS, DEFAULT_COLOR, SURPRISES } from '../../src/shared/deco/palette'
import { autoBg, bgOf, colorOf, contrast, cssVars, easter, offered, personShades, previewVars } from '../../src/shared/deco/logic'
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

describe('variables posées', () => {
  const today = day(2027, 6, 1)
  const base = { me: 'alex', theme: 'light', today } as const
  it('sans choix, rien n’est posé', () => {
    expect(cssVars(base)).toEqual({})
  })
  it('choisir la couleur d’origine ne pose rien', () => {
    expect(cssVars({ ...base, mine: { color: '#b8434f' } })).toEqual({})
  })
  it('applique la couleur de chacun', () => {
    const vars = cssVars({ ...base, theirs: { color: '#2f4a70' } })
    expect(Object.keys(vars).sort()).toEqual(['--antoine-base', '--antoine-ink', '--antoine-tint'])
    expect(vars['--antoine-base']).toBe('#2f4a70')
  })
  it('ne pose le fond qu’en clair', () => {
    expect(cssVars({ ...base, mine: { bg: 'sauge' } })).toEqual({ '--color-bg-top': '#e3e6d8', '--color-bg-bottom': '#e3e6d8' })
    expect(cssVars({ ...base, theme: 'dark', mine: { bg: 'sauge' } })).toEqual({})
  })
  it('n’applique pas le fond de l’autre', () => {
    expect(cssVars({ ...base, theirs: { bg: 'sauge' } })).toEqual({})
  })
})

describe('corrections de la relecture', () => {
  it('l’aperçu pose des valeurs explicites, même pour la couleur d’origine', () => {
    expect(previewVars('alex', '#b8434f', 'light')).toEqual({
      '--alex-base': '#b8434f', '--alex-tint': '#f6e0e1', '--alex-ink': '#8f2f3a',
      '--user-base': '#b8434f', '--user-tint': '#f6e0e1', '--user-ink': '#8f2f3a',
    })
    expect(previewVars('antoine', '#8a5a8c', 'dark')['--user-ink']).toBe('#d9b3db')
  })
  it('les boutons destructifs ne prennent pas la couleur d’une personne', () => {
    const css = readFileSync('src/shared/styles/ui.css', 'utf8')
    const rule = css.slice(css.indexOf('.btn--danger {'), css.indexOf('}', css.indexOf('.btn--danger {')))
    expect(rule).not.toMatch(/--(alex|antoine|user|other)-/)
  })
  it('en sombre, chaque teinte reste visible sur les jauges et lisible en blanc', () => {
    for (const { name, hex } of all) {
      const { base } = personShades(hex, 'dark')
      expect(contrast(base, '#4a3b32'), name).toBeGreaterThanOrEqual(2)
      expect(contrast(base, '#ffffff'), name).toBeGreaterThanOrEqual(4.5)
    }
  })
})
