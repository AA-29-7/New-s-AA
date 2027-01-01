import { describe, expect, it } from 'vitest'
import { buildProfile, folderId, parseFile, planIdeas } from '../../src/modules/menu/ideas'

const DAY = 86400000
const now = Date.UTC(2027, 0, 30)
const file = (rows: unknown) => parseFile('Voici :\n' + JSON.stringify(rows))
const row = (name: string, extra: object = {}) => ({ name, ingredients: ['riz'], link: `https://x.fr/${name}`, ...extra })

describe('fichier de recettes', () => {
  it('refuse un fichier illisible ou sans recette', () => {
    expect(() => parseFile('bonjour')).toThrow()
    expect(() => file([{ name: '' }, null, { ingredients: ['riz'] }])).toThrow()
  })
  it('ignore un lien qui n’est pas https', () => {
    expect(file([row('a', { link: 'javascript:alert(1)' })]).recipes[0].link).toBe('')
  })
})

describe('import', () => {
  const none = { ideas: [], recipes: [] }
  it('ajoute au plus 10 idées, sans doublon dans le fichier', () => {
    const plan = planIdeas(file([...Array(14)].map((_, i) => row(`p${i}`)).concat(row('p0'))), none, now)
    expect(plan.add).toHaveLength(10)
    expect(plan.add[0]).toMatchObject({ id: 'p0', name: 'p0', status: 'new', foundAt: now })
  })
  it('ne repropose pas une recette connue (même nom ou même lien) ni une idée refusée', () => {
    const data = {
      recipes: [{ id: 'r', name: 'Bo Bun', link: 'https://x.fr/connu', ingredients: ['a'] }],
      ideas: [{ id: 'gratin', name: 'Gratin', link: '', status: 'refused', foundAt: now }],
    }
    const plan = planIdeas(file([row('bo bun'), row('z', { link: 'https://x.fr/connu' }), row('GRATIN'), row('neuf')]), data, now)
    expect(plan.add.map((i) => i.name)).toEqual(['neuf'])
  })
  it('périme les idées de plus de 21 jours non gardées', () => {
    const idea = (id: string, age: number, status = 'new') => ({ id, name: id, link: '', status, foundAt: now - age * DAY })
    const plan = planIdeas(file([row('n')]), { recipes: [], ideas: [idea('vieille', 22), idea('jeune', 20), idea('gardee', 40, 'kept')] }, now)
    expect(plan.expire).toEqual(['vieille'])
  })
  it('complète les ingrédients d’une recette qui n’en a pas, jamais d’une autre', () => {
    const data = { ideas: [], recipes: [{ id: 'r1', name: 'a', link: '', ingredients: [] }, { id: 'r2', name: 'b', link: '', ingredients: ['déjà'] }] }
    const plan = planIdeas(file([{ complete: 'r1', ingredients: ['riz'] }, { complete: 'r2', ingredients: ['sel'] }, { complete: 'zz', ingredients: ['x'] }]), data, now)
    expect(plan.complete).toEqual([{ id: 'r1', ingredients: ['riz'] }])
    expect(plan.add).toEqual([])
  })
})

describe('profil', () => {
  const data = {
    exclude: ['ail'],
    recipes: [
      { id: 'r1', name: 'Bo bun', ingredients: ['riz'], votes: { alex: 1 } },
      { id: 'r2', name: 'Gratin', ingredients: ['crème'], votes: { alex: -1 } },
      { id: 'r3', name: 'Reel', ingredients: [], legend: 'du riz, 2 oeufs' },
    ],
    meals: [{ recipeId: 'r1' }, { recipeId: 'r1' }],
  }
  it('résume les goûts et les légendes à mettre au propre', () => {
    const text = buildProfile(data)
    expect(text).toContain('À éviter : ail')
    expect(text).toContain('Aimés : Bo bun')
    expect(text).toContain('Pas aimés : Gratin')
    expect(text).toContain('Souvent cuisinés : Bo bun (2)')
    expect(text).toContain('id r3')
  })
})

describe('folderId', () => {
  it('tolère un retour à la ligne ou une adresse complète collée dans le secret', () => {
    expect(folderId(' abc_D-1\n')).toBe('abc_D-1')
    expect(folderId('https://drive.google.com/drive/folders/abc_D-1?usp=sharing')).toBe('abc_D-1')
    expect(folderId('https://drive.google.com/drive/u/0/folders/abc_D-1/')).toBe('abc_D-1')
    expect(folderId('"abc_D-1"')).toBe('abc_D-1')
    expect(folderId(undefined)).toBe('')
  })
})
