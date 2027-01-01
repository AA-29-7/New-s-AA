import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { isoDate } from '../../../shared/lib/dates'
import { useToday } from '../../../shared/lib/useToday'
import { CheckCircle, ProgressBar } from '../../../shared/ui'
import { euros } from '../format'
import { objectifMatelas, repartir, repartitionActive, saisi, serieMois, sommeMensuelle } from '../logic'
import { AutoStatus } from '../parts/AutoStatus'
import { Frame } from '../parts/Frame'
import { Links } from '../parts/Links'
import type { Finances } from '../store'
import type { Etape } from '../types'

const UNDO_MS = 7000

function Details({ etape }: { etape: Etape }) {
  return (
    <>
      {etape.details.length > 0 && (
        <ul className="fin__list">
          {etape.details.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      )}
      <Links liens={etape.liens} />
    </>
  )
}

function NextStep({ f }: { f: Finances }) {
  const [skip, setSkip] = useState(0)
  const [done, setDone] = useState<string | null>(null)
  useEffect(() => {
    if (!done) return
    const t = window.setTimeout(() => setDone(null), UNDO_MS)
    return () => window.clearTimeout(t)
  }, [done])

  const restantes = f.plan!.etapes.filter((e) => !f.faites.includes(e.id))
  const etape = restantes[skip % Math.max(1, restantes.length)]

  return (
    <section className="card stack stack--sm">
      {done && (
        <div className="inset spread" role="status">
          <span>Étape faite 🎉</span>
          <button
            type="button"
            className="btn btn--text"
            onClick={() => {
              f.setEtape(done, false)
              setDone(null)
            }}
          >
            Annuler
          </button>
        </div>
      )}
      {etape ? (
        <>
          <span className="eyebrow">Prochaine étape · {etape.echeance}</span>
          <h2 className="fin__title">{etape.titre}</h2>
          <Details etape={etape} />
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => {
              f.setEtape(etape.id, true)
              setDone(etape.id)
              setSkip(0)
            }}
          >
            C’est fait
          </button>
          {restantes.length > 1 && (
            <button type="button" className="btn btn--text" onClick={() => setSkip((s) => (s + 1) % restantes.length)}>
              Voir la suivante
            </button>
          )}
        </>
      ) : (
        <h2 className="fin__title">Toutes les étapes sont faites 🏆</h2>
      )}
    </section>
  )
}

function Month({ f }: { f: Finances }) {
  const courant = isoDate(useToday()).slice(0, 7)
  const { revenu, part, livrets, depenses } = f.reglages
  const somme = saisi(revenu) && saisi(part) ? sommeMensuelle(revenu, part) : null
  const parts =
    somme !== null && saisi(livrets) && saisi(depenses) && f.plan
      ? repartir(somme, repartitionActive(f.plan.repartition, livrets, depenses))
      : null
  const valide = f.mois.includes(courant)

  return (
    <section className="card stack stack--sm">
      <span className="eyebrow">À placer ce mois-ci</span>
      {somme === null ? (
        <p className="muted">
          À compléter : <Link to="/finances/argent">ton revenu et ta part épargnée</Link>.
        </p>
      ) : (
        <>
          <p className="fin__big">{euros(somme)}</p>
          {parts ? (
            <div>
              {parts.map((p, i) => (
                <div key={i} className={`row${i === 0 ? ' row--first' : ''}`}>
                  <span className="row__body">
                    <span className="row__title">{p.nom}</span>
                    <span className="meta fin__sub">{p.ou}</span>
                  </span>
                  <strong>{euros(p.montant)}</strong>
                </div>
              ))}
              {saisi(depenses) && saisi(livrets) && (
                <p className="meta">Matelas de sécurité {livrets >= objectifMatelas(depenses) ? 'plein' : 'à remplir'}.</p>
              )}
            </div>
          ) : (
            <p className="muted">
              Répartition à compléter : <Link to="/finances/argent">livrets et dépenses</Link> et ton plan.
            </p>
          )}
        </>
      )}
      {valide ? (
        <div className="inset spread">
          <span>✓ Mois validé</span>
          <button type="button" className="btn btn--text" onClick={() => f.setMois(courant, false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn--secondary btn--block" disabled={somme === null} onClick={() => f.setMois(courant, true)}>
          Virements faits
        </button>
      )}
    </section>
  )
}

function Progress({ f }: { f: Finances }) {
  const courant = isoDate(useToday()).slice(0, 7)
  const etapes = f.plan?.etapes ?? []
  const faites = etapes.filter((e) => f.faites.includes(e.id)).length
  const serie = serieMois(f.mois, courant)
  return (
    <section className="card stack stack--sm">
      <div className="spread">
        <span className="eyebrow">Progression</span>
        <span className="streak">🔥 {serie} mois d’affilée</span>
      </div>
      {etapes.length > 0 && (
        <>
          <ProgressBar value={faites / etapes.length} large />
          <span className="meta">
            {faites} étape{faites > 1 ? 's' : ''} sur {etapes.length}
          </span>
        </>
      )}
    </section>
  )
}

function AllSteps({ f }: { f: Finances }) {
  const groupes = new Map<string, Etape[]>()
  for (const e of f.plan!.etapes) groupes.set(e.echeance, [...(groupes.get(e.echeance) ?? []), e])
  return (
    <details className="card fin__fold">
      <summary>Toutes les étapes</summary>
      {[...groupes].map(([echeance, etapes]) => (
        <div key={echeance} className="fin__group">
          <h3 className="eyebrow">{echeance}</h3>
          {etapes.map((e) => {
            const faite = f.faites.includes(e.id)
            return (
              <div key={e.id} className="row fin__step">
                <CheckCircle checked={faite} label={e.titre} onToggle={() => f.setEtape(e.id, !faite)} />
                <div className="row__body">
                  {e.details.length || e.liens.length ? (
                    <details className="fin__fold">
                      <summary className={faite ? 'row__title row__title--done' : 'row__title'}>{e.titre}</summary>
                      <Details etape={e} />
                    </details>
                  ) : (
                    <span className={faite ? 'row__title row__title--done' : 'row__title'}>{e.titre}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </details>
  )
}

export function AFaireScreen() {
  return (
    <Frame title="À faire">
      {(f) => (
        <div className="grid-auto">
          {f.plan ? (
            <NextStep f={f} />
          ) : (
            <section className="card stack stack--sm">
              <h2 className="fin__title">Commence par importer ton plan</h2>
              <Link to="/finances/reperes" className="btn btn--primary btn--block">
                Importer mon plan
              </Link>
            </section>
          )}
          <Month f={f} />
          <AutoStatus f={f} />
          <Progress f={f} />
          {f.plan && <AllSteps f={f} />}
        </div>
      )}
    </Frame>
  )
}
