/**
 * Palettes de la Déco du QG (charte §11, maquette 10a / 10b). Seul endroit où ces couleurs sont écrites.
 * Les teintes de la maquette trop claires pour du texte blanc sont foncées (contraste 4,5:1).
 */
import type { Person } from '../people'

export type Swatch = { name: string; hex: string }

export const DEFAULT_COLOR: Record<Person, string> = { alex: '#b8434f', antoine: '#8a5a8c' }

/** Teinte et encre d'origine (copie de tokens.css), pour l'aperçu. */
export const DEFAULT_SHADES = {
  alex: { light: { tint: '#f6e0e1', ink: '#8f2f3a' }, dark: { tint: '#5a2b31', ink: '#f0a3ab' } },
  antoine: { light: { tint: '#efe2ef', ink: '#6a4270' }, dark: { tint: '#47324b', ink: '#d9b3db' } },
}

const s = (name: string, hex: string): Swatch => ({ name, hex })

export const ASSORTED: Record<Person, Swatch[]> = {
  alex: [s('Grenade', '#b8434f'), s('Corail', '#b45c43'), s('Framboise', '#a8325e'), s('Rouille', '#a34e2c')],
  antoine: [s('Mauve', '#8a5a8c'), s('Prune', '#6d3b6b'), s('Glycine', '#6f62a8'), s('Indigo', '#4a4e8f')],
}

export const SURPRISES: Swatch[][] = [
  [s('Lagon', '#2e7d8c'), s('Moutarde', '#936e22'), s('Cobalt', '#3f62a8'), s('Olive', '#5b7a31')],
  [s('Pivoine', '#bb4e6e'), s('Marine', '#2f4a70'), s('Mandarine', '#ae5a26'), s('Céladon', '#477e73')],
  [s('Émeraude', '#2a8160'), s('Cerise', '#b83a3a'), s('Ambre', '#916922'), s('Ardoise', '#4b5d73')],
]

/** Surfaces des deux thèmes (voir tokens.css), pour calculer teintes et encres. */
export const SURFACE = { light: '#f9f2ea', dark: '#382c25' } as const

export type BgGroup = 'couleurs' | 'saisons' | 'fetes'
export type Bg = { id: string; name: string; group: BgGroup; top: string; bottom: string; emojis: string[] }

const bg = (group: BgGroup, id: string, name: string, top: string, bottom = top, ...emojis: string[]): Bg =>
  ({ id, name, group, top, bottom, emojis })

/** Le premier est le fond par défaut de l'application. */
export const BACKGROUNDS: Bg[] = [
  bg('couleurs', 'cachemire', 'Cachemire', '#ecdfd1', '#e7dacb'),
  bg('couleurs', 'creme', 'Crème', '#f5efdf'),
  bg('couleurs', 'grege', 'Grège', '#ebe4da'),
  bg('couleurs', 'guimauve', 'Guimauve', '#f3e6e2', '#f1e9e5'),
  bg('couleurs', 'sauge', 'Sauge', '#e3e6d8'),
  bg('couleurs', 'brume', 'Brume', '#e6ebf1'),
  bg('saisons', 'automne', 'Automne', '#efd5bd', '#ead9c8', '🍂', '🍁'),
  bg('saisons', 'hiver', 'Hiver', '#e2e8ef', '#ebeef2', '❄️', '⛄'),
  bg('saisons', 'printemps', 'Printemps', '#f3e2e6', '#eef0e2', '🌸', '🌷'),
  bg('saisons', 'ete', 'Été', '#f6e2b8', '#f3ead6', '☀️', '🌻'),
  bg('fetes', 'noel', 'Noël', '#e7d9cb', '#e2e6da', '🎄', '🎁'),
  bg('fetes', 'halloween', 'Halloween', '#ecd2b8', '#e6d8c8', '🎃', '🦇'),
  bg('fetes', 'valentin', 'Saint-Valentin', '#f3dcdd', '#f1e6e4', '💌', '💕'),
  bg('fetes', 'nouvelan', 'Nouvel an', '#ece3cc', '#e9e4dc', '🥂', '✨'),
  bg('fetes', 'anniv', 'Anniversaire', '#f2e0d6', '#efe6dc', '🎂', '🎈'),
  bg('fetes', 'paques', 'Pâques', '#f2ecd0', '#eaeedc', '🐣', '🥚'),
]
