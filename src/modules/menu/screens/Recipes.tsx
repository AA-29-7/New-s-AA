import { useState } from 'react'
import { Chip } from '../../../shared/ui'
import { fold, safeLink, score } from '../logic'
import { Header } from '../parts/Header'
import { RecipeSheet } from '../parts/RecipeSheet'
import { useMenu } from '../store'

export function RecipesScreen() {
  const menu = useMenu()
  const [open, setOpen] = useState<string | 'new' | null>(null)
  const [ban, setBan] = useState('')
  const [search, setSearch] = useState('')
  const recipe = menu.recipes.find((r) => r.id === open)
  const list = menu.recipes.filter((r) => fold(`${r.name} ${r.ingredients.join(' ')}`).includes(fold(search)))
  // Rien n'est modifiable avant d'avoir lu la base : une liste vide écraserait l'existante.
  if (menu.loading)
    return (
      <div className="page menu">
        <Header title="Recettes" />
        <p className="muted">Chargement…</p>
      </div>
    )
  return (
    <div className="page menu">
      <Header title="Recettes">
        <button type="button" className="btn btn--primary" onClick={() => setOpen('new')}>
          + Recette
        </button>
      </Header>

      {menu.ideas.length > 0 && (
        <section className="menu__section">
          <h2 className="eyebrow">Idées de la semaine</h2>
          <div className="grid-auto">
            {menu.ideas.map((idea) => (
              <article key={idea.id} className="card card--md">
                <h3 className="row__title">{idea.name}</h3>
                <p className="meta">{idea.ingredients.join(' · ')}</p>
                <div className="chips chips--wrap">
                  <Chip onClick={() => menu.keepIdea(idea)}>Garder</Chip>
                  <Chip onClick={() => menu.refuseIdea(idea.id)}>Non merci</Chip>
                  {safeLink(idea.link) && (
                    <a className="link-btn" href={safeLink(idea.link)} target="_blank" rel="noreferrer">
                      Voir ↗
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {menu.recipes.length > 6 && (
        <input className="field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Chercher un plat ou un ingrédient" aria-label="Chercher" />
      )}
      {list.length ? (
        <div className="card menu__list">
          {list.map((r, i) => (
            <button key={r.id} type="button" className={`row menu__slot${i ? '' : ' row--first'}`} onClick={() => setOpen(r.id)}>
              <span className="row__body">
                <span className="row__title">{r.name}</span>
                {!r.ingredients.length && <span className="meta"> · ingrédients à compléter</span>}
              </span>
              {score(r.votes) !== 0 && <span aria-label={score(r.votes) > 0 ? 'Aimée' : 'Pas aimée'}>{score(r.votes) > 0 ? '👍' : '👎'}</span>}
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="muted">Aucune recette pour l'instant. Ajoute la première.</p>
      )}

      <section className="menu__section">
        <h2 className="eyebrow">Ingrédients à éviter</h2>
        <div className="chips chips--wrap">
          {menu.exclude.map((e) => (
            <Chip key={e} onClick={() => menu.setExclude(menu.exclude.filter((x) => x !== e))} aria-label={`Retirer ${e}`}>
              {e} ✕
            </Chip>
          ))}
        </div>
        <form
          className="menu__inline"
          onSubmit={(e) => {
            e.preventDefault()
            if (ban.trim() && !menu.exclude.includes(ban.trim())) menu.setExclude([...menu.exclude, ban.trim()])
            setBan('')
          }}
        >
          <input className="field" value={ban} onChange={(e) => setBan(e.target.value)} placeholder="Ajouter un ingrédient" aria-label="Ingrédient à éviter" />
          <button type="submit" className="btn btn--secondary">
            Ajouter
          </button>
        </form>
      </section>

      {(open === 'new' || recipe) && <RecipeSheet key={open} menu={menu} recipe={recipe} onClose={() => setOpen(null)} />}
    </div>
  )
}
