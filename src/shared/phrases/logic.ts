/** La ligne d'Alex : ses phrases deux jours sur trois, une citation célèbre le troisième. */
export type Phrase = { id: string; text: string; createdAt: string }
/** La dernière phrase montrée : quel jour, et sa date d'ajout (sa place dans le tour). */
export type Turn = { day: number; after: string }
export type Line = { text: string; author?: string }

export const sortPhrases = <T extends Phrase>(items: T[]): T[] =>
  items.filter((p) => p.text).sort((a, b) => a.createdAt.localeCompare(b.createdAt))

/**
 * `own` est dans l'ordre d'ajout. Le tour avance d'une phrase par jour « à moi » où l'appli est ouverte :
 * ajouter ou supprimer ne change pas la phrase du jour. `turn` rendu : à enregistrer.
 */
export function lineOfDay(day: number, own: Phrase[], quotes: [string, string][], turn?: Turn): { line: Line; turn?: Turn } {
  const quote = (n: number) => ({ line: { text: quotes[n % quotes.length][0], author: quotes[n % quotes.length][1] } })
  if (!own.length) return quote(day)
  if (day % 3 === 2) return quote(Math.floor(day / 3))
  // La phrase déjà choisie pour ce jour, ou pour un jour plus récent vu sur un autre appareil.
  const chosen = turn && turn.day >= day ? own.find((p) => p.createdAt === turn.after) : undefined
  const phrase = chosen ?? own.find((p) => p.createdAt > (turn?.after ?? '')) ?? own[0]
  // Le tour ne recule jamais : sinon deux appareils à des dates différentes se le renverraient sans fin.
  const late = !!turn && turn.day > day
  return { line: { text: phrase.text }, turn: late ? undefined : { day, after: phrase.createdAt } }
}
