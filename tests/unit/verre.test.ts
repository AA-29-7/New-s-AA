import { describe, expect, it } from 'vitest'
import { addSip, isDrink, pickEmoji, sipOf } from '../../src/modules/habitudes/drink'

describe('verre à remplir', () => {
  it('seulement pour les unités de boisson', () => {
    expect(['L', 'l', 'Litres', 'cl', 'ml', 'verres', 'verre'].every(isDrink)).toBe(true)
    expect(['pages', 'km', '', undefined, 'lignes'].some(isDrink)).toBe(false)
  })
  it('avec un complément : « verres d’eau », « L de thé »', () => {
    expect(['verres d’eau', "L d'eau", 'litres d’eau', 'cl de jus'].every(isDrink)).toBe(true)
    expect(sipOf({ unite: 'verres d’eau' })).toBe(1)
  })
  it('un toucher = 25 cl, dans l’unité de l’habitude, sauf réglage', () => {
    expect([sipOf({ unite: 'L' }), sipOf({ unite: 'cl' }), sipOf({ unite: 'ml' }), sipOf({ unite: 'verres' })]).toEqual([0.25, 25, 250, 1])
    expect(sipOf({ unite: 'L', pas: 0.33 })).toBe(0.33)
  })
  it('remplit sans dépasser la cible, sans erreurs d’arrondi', () => {
    expect(addSip(0, 0.25, 1)).toBe(0.25)
    expect(addSip(0.9, 0.33, 1)).toBe(1)
    expect(addSip(0.2, 0.1, 1)).toBe(0.3)
    expect(addSip(1.5, 0.25, 1)).toBe(1.5)
  })
})

describe('emoji au choix', () => {
  it('garde le dernier emoji saisi, même composé', () => {
    expect(pickEmoji('🧘🎻')).toBe('🎻')
    expect(pickEmoji('abc 🏊‍♀️')).toBe('🏊‍♀️')
    expect(pickEmoji('👍🏽')).toBe('👍🏽')
    expect(pickEmoji('🇫🇷')).toBe('🇫🇷')
  })
  it('accepte les touches numérotées, refuse © et ®', () => {
    expect(pickEmoji('1️⃣')).toBe('1️⃣')
    expect(pickEmoji('❤️')).toBe('❤️')
    expect(pickEmoji('© ® ™')).toBeNull()
  })
  it('refuse le texte ordinaire', () => {
    expect(pickEmoji('abc 12')).toBeNull()
    expect(pickEmoji('')).toBeNull()
  })
})
