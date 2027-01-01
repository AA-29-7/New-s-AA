/** Petits mots doux, après une case cochée. */
const SWEET = [
  'Bravo, un pas de plus ✨',
  'Tu avances, et ça compte.',
  'Petite étape, vraie victoire 🌷',
  'Fière de toi.',
  'C’est exactement comme ça qu’on y arrive.',
]

export const sweetWord = (n: number) => SWEET[n % SWEET.length]
