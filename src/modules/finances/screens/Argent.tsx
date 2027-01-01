import { useState } from 'react'
import { ProgressBar } from '../../../shared/ui'
import { dateLongue, euros, pourcent } from '../format'
import { objectifMatelas, projection, revenuPassif, saisi, sommeMensuelle, TAUX_ACTIONS, TAUX_LIVRETS } from '../logic'
import { Amount } from '../parts/Amount'
import { AutoStatus } from '../parts/AutoStatus'
import { Chart } from '../parts/Chart'
import { Frame } from '../parts/Frame'
import { CHAMPS_RELEVE, type ChampReleve } from '../releve'
import type { Finances } from '../store'
import type { Montant } from '../types'

const CHAMPS: { champ: Montant; label: string; unit: '€' | '%'; max: number; step: number }[] = [
  { champ: 'revenu', label: 'Revenu net mensuel', unit: '€', max: 10000, step: 50 },
  { champ: 'part', label: 'Part épargnée', unit: '%', max: 100, step: 1 },
  { champ: 'livrets', label: 'Livrets', unit: '€', max: 100000, step: 500 },
  { champ: 'actions', label: 'Actions et ETF', unit: '€', max: 200000, step: 500 },
  { champ: 'depenses', label: 'Dépenses essentielles par mois', unit: '€', max: 6000, step: 50 },
  { champ: 'loyer', label: 'Loyer actuel', unit: '€', max: 3000, step: 10 },
]

function Cushion({ f }: { f: Finances }) {
  const { livrets, depenses } = f.reglages
  const objectif = saisi(depenses) ? objectifMatelas(depenses) : null
  return (
    <section className="card stack stack--sm">
      <span className="eyebrow">Matelas de sécurité</span>
      {objectif === null || !saisi(livrets) ? (
        <p className="muted">À compléter : livrets et dépenses essentielles.</p>
      ) : (
        <>
          <p className="fin__title">
            {euros(livrets)} sur {euros(objectif)}
          </p>
          <ProgressBar value={objectif > 0 ? livrets / objectif : 1} large />
          <span className="meta">{livrets >= objectif ? 'Plein ✓' : `Il manque ${euros(objectif - livrets)}.`}</span>
        </>
      )}
    </section>
  )
}

function Accounts({ f }: { f: Finances }) {
  const comptes = f.comptes
  if (!comptes?.groupes.length) return null
  return (
    <section className="card stack stack--sm">
      <span className="eyebrow">Mes comptes · relevé du {dateLongue(comptes.date)}</span>
      {comptes.groupes.map((g, i) => (
        <details key={i} className="fin__fold">
          <summary>
            <span className="fin__sum">
              <span className="row__title">{g.nom}</span>
              <strong>{euros(g.lignes.reduce((s, l) => s + l.montant, 0))}</strong>
            </span>
          </summary>
          {g.lignes.map((l, j) => (
            <div key={j} className="row">
              <span className="row__body">
                <span className="row__title">{l.nom}</span>
                <span className="meta fin__sub">{l.detail}</span>
              </span>
              <span>{euros(l.montant)}</span>
            </div>
          ))}
        </details>
      ))}
    </section>
  )
}

function Projection({ f }: { f: Finances }) {
  const [year, setYear] = useState(10)
  const { revenu, part, livrets, actions, depenses } = f.reglages
  const ready = saisi(revenu) && saisi(part) && saisi(livrets) && saisi(actions) && saisi(depenses) && f.plan

  if (!ready) {
    return (
      <section className="card stack stack--sm">
        <span className="eyebrow">Projection sur 25 ans</span>
        <p className="muted">À compléter : revenu, part épargnée, livrets, actions, dépenses essentielles et ton plan importé.</p>
      </section>
    )
  }

  const depart = { somme: sommeMensuelle(revenu, part), livrets, actions, depenses, repartition: f.plan!.repartition }
  const series = TAUX_ACTIONS.map((t) => projection(depart, t)) as [number[], number[], number[]]
  const [low, mid, high] = series.map((s) => s[year * 12])

  return (
    <section className="card stack stack--sm">
      <span className="eyebrow">Projection sur 25 ans</span>
      <p className="fin__big">{euros(mid)}</p>
      <span className="meta">
        {year === 0 ? 'Aujourd’hui' : `Dans ${year} an${year > 1 ? 's' : ''}`} · entre {euros(low)} et {euros(high)}
      </span>
      <Chart series={series} year={year} onYear={setYear} />
      <input
        type="range"
        className="fin__range"
        aria-label="Année de la projection"
        min={0}
        max={25}
        value={year}
        onChange={(e) => setYear(Number(e.target.value))}
      />
      <p>
        Revenu passif estimé : <strong>{euros(revenuPassif(mid))}</strong> par an, soit {euros(revenuPassif(mid) / 12)} par mois.
      </p>
      <p className="meta">
        Estimation, pas une promesse. Actions à {TAUX_ACTIONS.map(pourcent).join(', ')} par an, livrets à {pourcent(TAUX_LIVRETS)}.
      </p>
    </section>
  )
}

/** Saisie des montants, repliée une fois tout rempli : le résultat passe devant. */
function Amounts({ f }: { f: Finances }) {
  // Décidé à l'arrivée sur l'écran : la carte ne se referme pas pendant la saisie.
  const [open] = useState(() => CHAMPS.some(({ champ }) => !saisi(f.reglages[champ])))
  return (
    <details className="card fin__fold" open={open}>
      <summary className="row__title">Mes montants</summary>
      <div className="stack fin__group">
        {CHAMPS.map(({ champ, ...props }) => {
          const auto = (CHAMPS_RELEVE as readonly string[]).includes(champ) ? (champ as ChampReleve) : null
          return (
            <Amount
              key={champ}
              {...props}
              value={f.reglages[champ]}
              onCommit={(v) => f.setMontant(champ, v)}
              duReleve={!!auto && f.duReleve.includes(auto)}
              onRevenir={auto && f.remplaces.includes(auto) ? () => f.setMontant(champ, null) : undefined}
            />
          )
        })}
      </div>
    </details>
  )
}

export function ArgentScreen() {
  return (
    <Frame title="Mon argent">
      {(f) => (
        <div className="grid-auto">
          <AutoStatus f={f} />
          <Amounts f={f} />
          <div className="stack">
            <Projection f={f} />
            <Cushion f={f} />
            <Accounts f={f} />
          </div>
        </div>
      )}
    </Frame>
  )
}
