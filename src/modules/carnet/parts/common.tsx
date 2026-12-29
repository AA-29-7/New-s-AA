import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../../../shared/ui'
import { blankPrep } from '../data/demo'
import { offerDraft } from '../logic'
import { BASE, tripPath } from '../paths'
import { useCarnet } from '../store'
import type { Offer, PrepTrip } from '../types'

export { BASE }

/** En-tête d'écran : repère, titre, action à droite. */
export function ScreenHead({ eyebrow, title, lead, action }: { eyebrow: string; title: string; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="page__head chead">
      {lead}
      <div className="chead__text">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="chead__title">{title}</h1>
      </div>
      {action}
    </header>
  )
}

/** Mention des fonctions prévues mais pas encore disponibles (décision validée). */
export function Soon({ children }: { children?: ReactNode }) {
  return <span className="soon">{children ? <>{children} · </> : null}Available soon…</span>
}

function prepFromOffer(o: Offer): PrepTrip {
  const name = o.destination.split(',')[0]
  const prep = blankPrep(`d${o.id}`, name)
  const fill = (id: string, values: string[]) => {
    const step = prep.steps.find((s) => s.id === id)
    if (!step) return
    step.proposals[0].forEach((l, i) => {
      if (values[i]) l.v = values[i]
    })
    step.filled = true
    step.status = 'wip'
  }
  fill('dest', [o.destination, o.trip, o.weather, o.why])
  fill('dates', [o.dates])
  const budget = prep.steps.find((s) => s.id === 'budget')
  if (budget?.budget && o.price != null) {
    budget.budget[o.type === 'Hôtel' ? 'logement' : o.type === 'Activité' ? 'activites' : 'transport'] = o.price
    budget.status = 'wip'
    budget.filled = true
  }
  return prep
}

/** « Préparer ce voyage » : crée un brouillon pré-rempli et ouvre sa préparation. */
export function usePrepareOffer() {
  const carnet = useCarnet()
  const navigate = useNavigate()
  const toast = useToast()
  return (o: Offer) => {
    const id = `d${o.id}`
    const existing = carnet.tripById(id)
    if (existing?.state) {
      toast(`« ${existing.name} » est ${existing.state === 'archive' ? 'archivé' : 'annulé'} : réactive-le depuis le menu Gérer`)
      navigate(`${BASE}/voyages/${id}`)
      return
    }
    const fresh = prepFromOffer(o)
    const draft = offerDraft(existing, carnet.state.preps[id], fresh)
    if (draft) {
      carnet.createTrip({ name: draft.name, owner: 'both' }, draft)
      toast(draft === fresh ? `« ${draft.name} » pré-rempli : destination, dates, budget` : `« ${draft.name} » retrouvé`)
    }
    navigate(tripPath(id, 'prep'))
  }
}
