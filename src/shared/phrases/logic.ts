/** La ligne d'Alex : ses phrases deux jours sur trois, une citation célèbre le troisième. */
export type Phrase = { id: string; text: string; createdAt: string }

export const sortPhrases = <T extends Phrase>(items: T[]): T[] =>
  items.filter((p) => p.text).sort((a, b) => a.createdAt.localeCompare(b.createdAt))

export function lineOfDay(day: number, own: string[], quotes: [string, string][]): { text: string; author?: string } {
  const quote = (n: number) => ({ text: quotes[n % quotes.length][0], author: quotes[n % quotes.length][1] })
  if (!own.length) return quote(day)
  if (day % 3 === 2) return quote(Math.floor(day / 3))
  // Rang du jour parmi les jours « à moi » : aucune phrase n'est sautée.
  return { text: own[(Math.floor(day / 3) * 2 + (day % 3)) % own.length] }
}
