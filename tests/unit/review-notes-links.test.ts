import { describe, expect, it } from 'vitest'
import { pagePatch } from '../../src/modules/carnet/logic'
import { linkFromShare, typedLink } from '../../src/modules/menu/logic'

describe('jour d’une page du carnet', () => {
  it('garde le jour d’une note écrite sur place quand on la corrige', () => {
    expect(pagePatch({ day: 3 }, 0, true, { text: 'x' })).toEqual({ text: 'x' })
  })
  it('note le jour d’une page par jour qui n’en avait pas', () => {
    expect(pagePatch({}, 2, true, { text: 'x' })).toEqual({ day: 3, text: 'x' })
  })
  it('n’ajoute rien en carnet libre', () => {
    expect(pagePatch({}, 2, false, { text: 'x' })).toEqual({ text: 'x' })
  })
})

describe('lien saisi ou partagé', () => {
  it('passe http en https au lieu de l’effacer', () => {
    expect(typedLink(' HTTP://exemple.fr/recette ')).toBe('https://exemple.fr/recette')
    expect(typedLink('https://exemple.fr/a')).toBe('https://exemple.fr/a')
    expect(typedLink('javascript:alert(1)')).toBe('')
  })
  it('garde aussi un lien http reçu par partage', () => {
    expect(linkFromShare(new URLSearchParams({ texte: 'Regarde http://exemple.fr/r' })).link).toBe('https://exemple.fr/r')
  })
})
