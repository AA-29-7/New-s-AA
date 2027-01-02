/** Verre à remplir (habitudes « quantité » de boisson) et emoji au choix. Règles pures. */

/** Un toucher = 25 cl, dans l'unité saisie. */
const SIPS: [RegExp, number][] = [
  [/^(l|litres?)$/, 0.25],
  [/^cl$/, 25],
  [/^ml$/, 250],
  [/^verres?$/, 1],
]
/** « verres d’eau », « L de thé » : seule l'unité compte. */
const bare = (unit: string | undefined) => (unit ?? '').trim().toLowerCase().replace(/\s+(de\s|d['’]).*$/, '')
const sipFor = (unit: string | undefined) => SIPS.find(([re]) => re.test(bare(unit)))?.[1]

export const isDrink = (unit: string | undefined) => sipFor(unit) !== undefined

export const sipOf = (h: { unite?: string; pas?: number }) => h.pas || sipFor(h.unite) || 1

/** Nouveau total du jour après un toucher : jamais au-delà de la cible. */
export function addSip(value: number, sip: number, target: number): number {
  if (value >= target) return value
  return Math.min(target, Math.round((value + sip) * 1000) / 1000)
}

/** Dernier emoji d'un texte tapé au clavier du téléphone ; null s'il n'y en a pas. */
export function pickEmoji(text: string): string | null {
  const graphemes = [...new Intl.Segmenter().segment(text)].map((s) => s.segment)
  return graphemes.reverse().find((g) => /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|\p{Emoji_Modifier_Base}|\u20E3|\p{Regional_Indicator}/u.test(g)) ?? null
}
