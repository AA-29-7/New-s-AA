import { Link } from 'react-router-dom'
import { ProgressBar, Segment } from '../../../shared/ui'
import { euros, pourcent } from '../format'
import { ASSURANCE_PRET, DUREE_PRET_MOIS, ENDETTEMENT_MAX, FRAIS_ACHAT, immobilier, TAUX_PRET } from '../logic'
import { Amount } from '../parts/Amount'
import { Frame } from '../parts/Frame'
import type { Finances } from '../store'

function Result({ label, value, note }: { label: string; value: string | null; note?: string }) {
  return (
    <div className="row">
      <span className="row__body">
        <span className="row__title">{label}</span>
        {note && <span className="meta fin__sub">{note}</span>}
      </span>
      {value === null ? <span className="tag">à compléter</span> : <strong>{value}</strong>}
    </div>
  )
}

function Simulation({ f }: { f: Finances }) {
  const choix = f.reglages.choix ?? 'louer'
  const res = immobilier(choix, f.reglages)
  const argent = (v: number | null) => (v === null ? null : euros(v))
  const taux = res.endettement

  return (
    <div className="grid-auto">
      <section className="card stack">
        <Segment
          label="Projet"
          options={[
            { value: 'louer', label: 'Louer le bien' },
            { value: 'vivre', label: 'Y vivre' },
          ]}
          value={choix}
          onChange={f.setChoix}
        />
        <Amount label="Prix du bien" unit="€" max={600000} step={1000} value={f.reglages.prix} onCommit={(v) => f.setMontant('prix', v)} />
        <Amount label="Apport" unit="€" max={200000} step={500} value={f.reglages.apport} onCommit={(v) => f.setMontant('apport', v)} />
        {choix === 'louer' && (
          <Amount label="Loyer perçu" unit="€" max={3000} step={10} value={f.reglages.loyerPercu} onCommit={(v) => f.setMontant('loyerPercu', v)} />
        )}
        <p className="meta">
          Revenu, loyer actuel, livrets et dépenses viennent de <Link to="/finances/argent">Mon argent</Link>.
        </p>
      </section>
      <section className="card stack stack--sm">
        <span className="eyebrow">Taux d’endettement · limite {pourcent(ENDETTEMENT_MAX)}</span>
        {taux === null ? (
          <span className="tag fin__start">à compléter</span>
        ) : (
          <>
            <p className="fin__big">{pourcent(taux)}</p>
            <ProgressBar value={taux / ENDETTEMENT_MAX} ink={taux > ENDETTEMENT_MAX} large />
            <span className="meta">{taux > ENDETTEMENT_MAX ? '⚠️ Au-dessus de la limite' : '✓ Sous la limite'}</span>
          </>
        )}
        <div>
          <Result label="Mensualité" value={argent(res.mensualite)} note="assurance comprise" />
          {choix === 'louer' ? (
            <Result label="Effort mensuel" value={argent(res.effort)} note="ce que tu ajoutes chaque mois" />
          ) : (
            <Result
              label="Effort mensuel"
              value={res.effort === null ? null : `${res.effort > 0 ? '+' : ''}${euros(res.effort)}`}
              note="par rapport à ton loyer actuel"
            />
          )}
          <Result label="Prix maximum" value={argent(res.prixMax)} note="avec le même apport" />
          <Result label="Apport restant à réunir" value={argent(res.apportRestant)} note="hors matelas de sécurité" />
        </div>
        <p className="meta">
          Estimation : prêt de {DUREE_PRET_MOIS / 12} ans à {pourcent(TAUX_PRET, 2)}, assurance {pourcent(ASSURANCE_PRET)}, frais d’achat{' '}
          {pourcent(FRAIS_ACHAT)}. Seule une banque peut confirmer.
        </p>
      </section>
    </div>
  )
}

export function ImmobilierScreen() {
  return <Frame title="Immobilier">{(f) => <Simulation f={f} />}</Frame>
}
