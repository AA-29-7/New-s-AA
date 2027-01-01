/** Règles de la Déco du QG : contraste, nuances, calendrier, choix courant. Fonctions pures. */
import { otherOf, type Person } from '../people'
import { addDays } from '../lib/dates'
import type { Theme } from '../theme'
import { BACKGROUNDS, DEFAULT_COLOR, DEFAULT_SHADES, SURFACE, type Bg, type Swatch } from './palette'

export type Deco = { color?: string; bg?: string; auto?: boolean }

const HEX = /^#[0-9a-f]{6}$/i
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
/** `t` = part de `b` dans le mélange. */
const mix = (a: string, b: string, t: number) => {
  const other = rgb(b)
  return toHex(rgb(a).map((v, i) => v + (other[i] - v) * t))
}
const linear = (hex: string) =>
  rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
const luminance = (hex: string) => {
  const [r, g, b] = linear(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function lab(hex: string) {
  const [r, g, b] = linear(hex)
  const f = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116)
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

/** Deux couleurs qu'on confondrait (ΔE CIE76). */
export function tooClose(a: string, b: string): boolean {
  const [x, y] = [lab(a), lab(b)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 25
}

export function personShades(hex: string, theme: Theme) {
  const tint = mix(SURFACE[theme], hex, theme === 'light' ? 0.14 : 0.35)
  const toward = theme === 'light' ? '#000000' : '#ffffff'
  let t = theme === 'light' ? 0.2 : 0.55
  while (t < 1 && contrast(mix(hex, toward, t), tint) < 4.5) t += 0.05
  // En sombre, on éclaircit la couleur tant que le texte blanc reste lisible dessus.
  let light = 0
  while (theme === 'dark' && contrast(mix(hex, '#ffffff', light + 0.02), '#ffffff') >= 4.5) light += 0.02
  return { base: mix(hex, '#ffffff', light), tint, ink: mix(hex, toward, Math.min(t, 1)) }
}

/** Variables de la carte d'aperçu : toujours explicites, pour ne pas hériter de la couleur gardée. */
export function previewVars(person: Person, hex: string, theme: Theme): Record<string, string> {
  const { base, tint, ink } = hex === DEFAULT_COLOR[person] ? { base: hex, ...DEFAULT_SHADES[person][theme] } : personShades(hex, theme)
  return {
    [`--${person}-base`]: base, [`--${person}-tint`]: tint, [`--${person}-ink`]: ink,
    '--user-base': base, '--user-tint': tint, '--user-ink': ink,
  }
}

export const offered = (list: Swatch[], otherHex: string) => list.filter((s) => !tooClose(s.hex, otherHex))

/** Dimanche de Pâques (calendrier grégorien). */
export function easter(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1)
}

/** Fond de saison ou de fête du jour ; les fêtes passent devant. */
export function autoBg(date: Date): string {
  const md = (date.getMonth() + 1) * 100 + date.getDate()
  const within = (from: number, to: number) => md >= from && md <= to
  const sunday = easter(date.getFullYear())
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  if (within(1201, 1226)) return 'noel'
  if (md >= 1227 || md <= 102) return 'nouvelan'
  if (within(207, 214)) return 'valentin'
  if (day >= addDays(sunday, -7) && day <= addDays(sunday, 1)) return 'paques'
  if (within(1024, 1031)) return 'halloween'
  if (within(321, 620)) return 'printemps'
  if (within(621, 922)) return 'ete'
  if (within(923, 1220)) return 'automne'
  return 'hiver'
}

export function colorOf(deco: Deco | undefined, person: Person): string {
  return typeof deco?.color === 'string' && HEX.test(deco.color) ? deco.color.toLowerCase() : DEFAULT_COLOR[person]
}

export function bgOf(deco: Deco | undefined, today: Date): Bg {
  const id = deco?.auto ? autoBg(today) : deco?.bg
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0]
}

/** Variables CSS à poser sur <html>. Vide sans choix : les tokens d'origine s'appliquent. */
export function cssVars({ me, mine, theirs, theme, today }: { me: Person; mine?: Deco; theirs?: Deco; theme: Theme; today: Date }) {
  const vars: Record<string, string> = {}
  for (const [person, deco] of [[me, mine], [otherOf(me), theirs]] as const) {
    const color = colorOf(deco, person)
    if (color === DEFAULT_COLOR[person]) continue
    const shades = personShades(color, theme)
    vars[`--${person}-base`] = shades.base
    vars[`--${person}-tint`] = shades.tint
    vars[`--${person}-ink`] = shades.ink
  }
  // En sombre, le fond reste celui du thème.
  const chosen = bgOf(mine, today)
  if (theme === 'light' && chosen !== BACKGROUNDS[0]) {
    vars['--color-bg-top'] = chosen.top
    vars['--color-bg-bottom'] = chosen.bottom
  }
  return vars
}
