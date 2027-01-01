import { useState } from 'react'
import { Chip, Sheet } from '../../../shared/ui'
import { cleanLegend, excluded, safeLink, typedLink } from '../logic'
import type { WithId } from '../../../lib/data'
import type { Menu } from '../store'
import type { Recipe } from '../types'

export function RecipeSheet({
  menu,
  recipe,
  start,
  onClose,
}: {
  menu: Menu
  recipe?: WithId<Recipe>
  /** Valeurs de départ (partage reçu). */
  start?: { name: string; link: string }
  onClose: () => void
}) {
  const [name, setName] = useState(recipe?.name ?? start?.name ?? '')
  const [link, setLink] = useState(recipe?.link ?? start?.link ?? '')
  const [ingredients, setIngredients] = useState(recipe?.ingredients.join('\n') ?? '')
  const [steps, setSteps] = useState(recipe?.steps ?? '')
  const [legend, setLegend] = useState(recipe?.legend ?? '')
  /** Valeurs à l'ouverture : seuls les champs que la personne a changés seront envoyés. */
  const [initial] = useState(() => ({ name, link, ingredients, steps, legend }))
  const lines = cleanLegend(ingredients)
  const avoid = excluded(lines, menu.exclude)
  const vote = recipe?.votes?.[menu.me] ?? 0
  return (
    <Sheet open onClose={onClose} title={recipe ? 'La recette' : 'Nouvelle recette'}>
      <form
        className="menu__form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          const data = { name: name.trim(), link: typedLink(link), ingredients: lines, steps, legend: legend.trim() }
          if (!recipe) menu.createRecipe(data)
          else {
            const now = { name, link, ingredients, steps, legend }
            const changed = (Object.keys(now) as (keyof typeof now)[]).filter((k) => now[k] !== initial[k])
            menu.editRecipe(recipe.id, Object.fromEntries(changed.map((k) => [k, data[k]])))
          }
          onClose()
        }}
      >
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du plat" aria-label="Nom du plat" required />
        <input className="field" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Lien (Instagram, site, vidéo)" aria-label="Lien" />
        {recipe?.link && (
          <a className="link-btn" href={safeLink(recipe.link)} target="_blank" rel="noreferrer">
            Ouvrir le lien ↗
          </a>
        )}
        <textarea className="field" value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={'Ingrédients, un par ligne\n200 g de riz'} aria-label="Ingrédients" />
        {avoid.length > 0 && <p className="banner">À éviter : {avoid.join(', ')}</p>}
        <textarea className="field" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="Étapes (facultatif)" aria-label="Étapes" />
        {!ingredients.trim() && (
          <textarea className="field" value={legend} onChange={(e) => setLegend(e.target.value)} placeholder="Ou colle la légende Instagram : les ingrédients seront mis au propre au prochain passage" aria-label="Légende" />
        )}
        {recipe && (
          <div className="chips chips--wrap">
            <Chip active={vote === 1} onClick={() => menu.vote(recipe.id, vote === 1 ? 0 : 1)}>
              👍 J'aime
            </Chip>
            <Chip active={vote === -1} onClick={() => menu.vote(recipe.id, vote === -1 ? 0 : -1)}>
              👎 Bof
            </Chip>
          </div>
        )}
        <button type="submit" className="btn btn--primary btn--block">
          Enregistrer
        </button>
        {recipe && (
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => {
              if (!window.confirm(`Supprimer « ${recipe.name} » ?`)) return
              menu.removeRecipe(recipe.id)
              onClose()
            }}
          >
            Supprimer la recette
          </button>
        )}
      </form>
    </Sheet>
  )
}
