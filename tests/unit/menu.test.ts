import { describe, expect, it } from 'vitest'
import { cleanLegend, excluded, linkFromShare, parseLine, rankIdeas, safeLink, shoppingList, weekDays, weekStart } from '../../src/modules/menu/logic'

describe('semaine', () => {
  it('commence le lundi et compte sept jours', () => {
    expect(weekStart(new Date(2026, 11, 29))).toBe('2026-12-28')
    expect(weekStart(new Date(2027, 0, 3))).toBe('2026-12-28')
    expect(weekDays('2026-12-28')).toHaveLength(7)
    expect(weekDays('2026-12-28')[6]).toBe('2027-01-03')
  })
})

describe('ingrédients à éviter', () => {
  it('ne confond pas « ail » avec « volaille »', () => {
    expect(excluded(['Blanc de volaille', 'du travail'], ['ail'])).toEqual([])
  })
  it('ignore accents, majuscules et pluriels', () => {
    expect(excluded(['3 Échalotes', '2 oignons rouges', "1 gousse d'ail"], ['echalote', 'oignon', 'ail'])).toHaveLength(3)
  })
  it('ignore une exclusion vide', () => {
    expect(excluded(['riz'], ['', ' '])).toEqual([])
  })
})

describe('lignes d’ingrédient', () => {
  it.each([
    ['200 g de riz', '200 g', 'riz'],
    ["2 c. à soupe d'huile", '2 c. à soupe', 'huile'],
    ['3 œufs', '3', 'œufs'],
    ['sel', '', 'sel'],
    ['1/2 citron', '1/2', 'citron'],
    ['1 litre de lait', '1 litre', 'lait'],
    ['2 gros oignons', '2', 'gros oignons'],
  ])('%s', (line, qty, name) => {
    expect(parseLine(line)).toMatchObject({ qty, name })
  })
  it('même clé au singulier et au pluriel', () => {
    expect(parseLine('2 Tomates').key).toBe(parseLine('tomate').key)
  })
})

describe('liste de courses', () => {
  const recipes = [
    { id: 'r1', ingredients: ['200 g de riz', '2 tomates'] },
    { id: 'r2', ingredients: ['100 g riz', ''] },
  ]
  const meals = [
    { date: '2026-12-28', recipeId: 'r1' },
    { date: '2026-12-29', recipeId: 'r2' },
    { date: '2027-01-10', recipeId: 'r1' },
    { date: '2026-12-30', recipeId: null },
  ]
  const items = [
    { id: '2026-12-28_riz', week: '2026-12-28', key: 'riz', name: 'riz', checked: true, manual: false },
    { id: 'm1', week: '2026-12-28', key: 'savon', name: 'Savon', checked: false, manual: true },
    { id: 'old', week: '2026-12-21', key: 'lait', name: 'Lait', checked: false, manual: true },
  ]
  const list = shoppingList(meals, recipes, items, '2026-12-28')
  it('regroupe par nom, quantités côte à côte, sur la semaine seulement', () => {
    expect(list.find((l) => l.key === 'riz')).toMatchObject({ qty: ['200 g', '100 g'], checked: true })
    expect(list.find((l) => l.key === 'tomate')).toMatchObject({ qty: ['2'], checked: false, manual: false })
  })
  it('garde les ajouts à la main de la semaine, pas des autres', () => {
    expect(list.map((l) => l.key).sort()).toEqual(['riz', 'savon', 'tomate'])
  })
})

describe('classement des idées', () => {
  const idea = (name: string, ingredients: string[], status = 'new' as const) => ({ id: name, name, ingredients, status, foundAt: 1 })
  const recipes = [
    { id: 'a', ingredients: ['coriandre', 'riz'], votes: { alex: 1 } },
    { id: 'b', ingredients: ['crème'], votes: { antoine: -1 } },
  ]
  it('masque les exclusions et les idées déjà traitées, classe selon les goûts', () => {
    const ranked = rankIdeas(
      [idea('Gratin', ['crème']), idea('Bol', ['coriandre', 'riz']), idea('Soupe', ['oignon']), { ...idea('Vu', ['riz']), status: 'refused' as const }],
      recipes, [], '2026-12-28', ['oignon'],
    )
    expect(ranked.map((i) => i.name)).toEqual(['Bol', 'Gratin'])
  })
  it('favorise les ingrédients déjà prévus cette semaine', () => {
    const ranked = rankIdeas(
      [idea('X', ['pâtes']), idea('Y', ['fenouil'])],
      [{ id: 'c', ingredients: ['fenouil'], votes: {} }], [{ date: '2026-12-28', recipeId: 'c' }], '2026-12-28', [],
    )
    expect(ranked[0].name).toBe('Y')
  })
})

describe('liens et légendes', () => {
  it('n’accepte que https', () => {
    expect(safeLink(' https://instagram.com/reel/x ')).toBe('https://instagram.com/reel/x')
    expect(safeLink('javascript:alert(1)')).toBe('')
    expect(safeLink('n’importe quoi')).toBe('')
  })
  it('retrouve le lien partagé, même noyé dans le texte (Android)', () => {
    const p = new URLSearchParams({ texte: 'Regarde https://www.instagram.com/reel/abc/?igsh=1 !', titre: 'Bo bun' })
    expect(linkFromShare(p)).toEqual({ link: 'https://www.instagram.com/reel/abc/?igsh=1', name: 'Bo bun' })
    expect(linkFromShare(new URLSearchParams({ lien: 'https://x.fr/a' }))).toEqual({ link: 'https://x.fr/a', name: '' })
  })
  it('nettoie une légende collée en lignes', () => {
    expect(cleanLegend('• 200 g de riz\n\n✅ 2 oeufs\n#recette #food\n- sel')).toEqual(['200 g de riz', '2 oeufs', 'sel'])
  })
})
