import { useMemo } from 'react'
import { useCollection, useRepo, type WithId } from '../../lib/data'
import { isoDate } from '../../shared/lib/dates'
import { useToday } from '../../shared/lib/useToday'
import { usePerson } from '../../shared/person'
import { rankIdeas, shoppingList, weekStart, type ShoppingLine } from './logic'
import type { Idea, Meal, Recipe, Settings, ShoppingDoc, Slot } from './types'

/** Écritures lancées sans attendre : hors connexion, la promesse ne se résout qu'au retour du réseau. */
const fire = (p: Promise<unknown>) => void p.catch((e) => console.error('Écriture refusée', e))
const SETTINGS_ID = 'menu_foyer'
const COMMON = { ownerId: null }

export function useMenu() {
  const { me } = usePerson()
  const recipeDocs = useCollection<Recipe>('menuRecipes')
  const mealDocs = useCollection<Meal>('menuMeals')
  const itemDocs = useCollection<ShoppingDoc>('menuShopping')
  const ideaDocs = useCollection<Idea>('menuIdeas')
  const settingsDocs = useCollection<Settings>('menuSettings')
  const recipesRepo = useRepo<Recipe>('menuRecipes')
  const mealsRepo = useRepo<Meal>('menuMeals')
  const itemsRepo = useRepo<ShoppingDoc>('menuShopping')
  const ideasRepo = useRepo<Idea>('menuIdeas')
  const settingsRepo = useRepo<Settings>('menuSettings')

  return useMemo(() => {
    const recipes = [...recipeDocs.docs].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    const meals = mealDocs.docs
    const exclude = settingsDocs.docs.find((d) => d.id === SETTINGS_ID)?.exclude ?? []
    const week = weekStart(new Date())
    return {
      me,
      loading: recipeDocs.loading || mealDocs.loading || itemDocs.loading || ideaDocs.loading || settingsDocs.loading,
      recipes,
      meals,
      exclude,
      ideas: rankIdeas(ideaDocs.docs, recipes, meals, week, exclude),
      meal: (date: string, slot: Slot) => meals.find((m) => m.id === `${date}_${slot}`),
      shopping: (start: string) => shoppingList(meals, recipes, itemDocs.docs, start),

      setMeal(date: string, slot: Slot, value: { recipeId: string | null; text: string }) {
        const id = `${date}_${slot}`
        if (!value.recipeId && !value.text.trim()) fire(mealsRepo.remove(id))
        else fire(mealsRepo.upsert(id, { date, slot, recipeId: value.recipeId, text: value.text.trim(), ...COMMON }))
      },
      /** Crée ou remplace une recette ; renvoie tout de suite, même hors connexion. */
      saveRecipe(id: string | null, data: Pick<Recipe, 'name' | 'ingredients' | 'steps' | 'link' | 'legend'>) {
        const key = id ?? `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
        fire(recipesRepo.upsert(key, { ...data, ...COMMON }))
        return key
      },
      vote(id: string, value: number) {
        fire(recipesRepo.upsert(id, { votes: { [me]: value }, ...COMMON }))
      },
      removeRecipe(id: string) {
        fire(recipesRepo.remove(id))
      },
      check(week: string, line: ShoppingLine, checked: boolean) {
        fire(itemsRepo.upsert(line.id, { week, key: line.key, name: line.name, manual: line.manual, checked, ...COMMON }))
      },
      addItem(week: string, name: string) {
        const id = `${week}_m${Date.now().toString(36)}`
        fire(itemsRepo.upsert(id, { week, key: id, name, manual: true, checked: false, ...COMMON }))
      },
      removeItem(id: string) {
        fire(itemsRepo.remove(id))
      },
      keepIdea(idea: WithId<Idea>) {
        const { name, ingredients, steps, link } = idea
        fire(recipesRepo.upsert(`idee_${idea.id}`, { name, ingredients, steps, link, legend: '', ...COMMON }))
        fire(ideasRepo.upsert(idea.id, { status: 'kept', ...COMMON }))
      },
      refuseIdea(id: string) {
        fire(ideasRepo.upsert(id, { status: 'refused', ...COMMON }))
      },
      setExclude(list: string[]) {
        fire(settingsRepo.upsert(SETTINGS_ID, { exclude: list, ...COMMON }))
      },
    }
  }, [me, recipeDocs, mealDocs.docs, itemDocs.docs, ideaDocs.docs, settingsDocs.docs, mealDocs.loading, itemDocs.loading, ideaDocs.loading, settingsDocs.loading, recipeDocs.loading, recipeDocs.docs])
}

export type Menu = ReturnType<typeof useMenu>

/** Carte de l'accueil : le repas du soir et ce qu'il reste à acheter. */
export function useMenuSummary() {
  const today = useToday()
  const menu = useMenu()
  if (menu.loading) return { title: 'Au menu' }
  const dinner = menu.meal(isoDate(today), 'soir')
  const title = menu.recipes.find((r) => r.id === dinner?.recipeId)?.name || dinner?.text || 'Rien de prévu ce soir'
  const left = menu.shopping(weekStart(today)).filter((l) => !l.checked).length
  return { title, note: left ? `${left} à acheter` : undefined }
}
