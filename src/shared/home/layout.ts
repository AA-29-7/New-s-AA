/** Disposition de l'accueil : ordre des blocs, blocs retirés, cartes en « Bande ». Fonctions pures. */
export type Saved = { order?: unknown; hidden?: unknown; band?: unknown }
export type Layout = { order: string[]; hidden: string[]; band: string[] }

/** Liste d'identifiants connus, sans doublon ; tout le reste est ignoré. */
const ids = (value: unknown, known: string[]): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => known.includes(v)))] : []

export function resolve(saved: Saved | undefined, defaults: string[]): Layout {
  const order = ids(saved?.order, defaults)
  // Un bloc absent du réglage (nouveau module) se place après son voisin d'origine.
  defaults.forEach((id, i) => {
    if (!order.includes(id)) order.splice(i === 0 ? 0 : order.indexOf(defaults[i - 1]) + 1, 0, id)
  })
  return { order, hidden: ids(saved?.hidden, defaults), band: ids(saved?.band, defaults) }
}

export function move(order: string[], id: string, to: number): string[] {
  if (!order.includes(id)) return order
  const next = order.filter((o) => o !== id)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id)
  return next
}

export const toggle = (list: string[], id: string): string[] => (list.includes(id) ? list.filter((o) => o !== id) : [...list, id])
