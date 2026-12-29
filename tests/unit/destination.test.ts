import { describe, expect, it } from 'vitest'
import { destinationEmoji } from '../../src/modules/carnet/destination'

const of = (name: string, country = '', emoji = '🧳') => destinationEmoji({ name, country, emoji })

describe('émoji de la destination (frise)', () => {
  it('donne le symbole d’une ville connue, sans tenir compte des accents ni de la casse', () => {
    expect(of('Rome', 'Italie')).toBe('🏛️')
    expect(of('SEVILLE')).toBe('💃')
    expect(of('Week-end à New York')).toBe('🗽')
  })

  it('sinon donne le drapeau du pays, saisi ou écrit dans le nom', () => {
    expect(of('Bilbao', 'Espagne')).toBe('🇪🇸')
    expect(of('Japon')).toBe('🇯🇵')
    expect(of('Road trip', 'États-Unis')).toBe('🇺🇸')
    expect(of('Week-end en Afrique du Sud')).toBe('🇿🇦')
  })

  it('ne confond pas un morceau de mot avec une ville', () => {
    expect(of('Romorantin', 'France')).toBe('🇫🇷')
  })

  it('garde l’émoji du voyage quand la destination est inconnue', () => {
    expect(of('Surprise', '', '🎁')).toBe('🎁')
  })
})
