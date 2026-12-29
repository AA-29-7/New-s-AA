import { useNavigate, useSearchParams } from 'react-router-dom'
import { linkFromShare } from '../logic'
import { Header } from '../parts/Header'
import { RecipeSheet } from '../parts/RecipeSheet'
import { useMenu } from '../store'

/** Arrivée d'un partage (raccourci iPhone, menu Partager d'Android). */
export function AddScreen() {
  const menu = useMenu()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  return (
    <div className="page menu">
      <Header title="Ajouter une recette" />
      {!menu.loading && <RecipeSheet menu={menu} start={linkFromShare(params)} onClose={() => navigate('/menu/recettes', { replace: true })} />}
    </div>
  )
}
