import { useState } from 'react'
import { Sheet, useToast } from '../../../shared/ui'
import { validerPlan, type Validation } from '../logic'
import { AutoSetup } from '../parts/AutoSetup'
import { Frame } from '../parts/Frame'
import { Links } from '../parts/Links'
import type { Finances } from '../store'
import type { Explication } from '../types'

function Accordion({ title, items }: { title: string; items: (Explication | { question: string; reponse: string; liens?: undefined })[] }) {
  if (!items.length) return null
  return (
    <section className="card">
      <h2 className="eyebrow">{title}</h2>
      {items.map((x, i) => (
        <details key={i} className="fin__fold row fin__qa">
          <summary className="row__title">{x.question}</summary>
          <p className="fin__text">{x.reponse}</p>
          <Links liens={x.liens ?? []} />
        </details>
      ))}
    </section>
  )
}

function Import({ f, onClose }: { f: Finances; onClose: () => void }) {
  const [json, setJson] = useState('')
  const [res, setRes] = useState<Validation | null>(null)
  const toast = useToast()
  const compte = res?.ok ? res.plan.comptes.groupes.reduce((s, g) => s + g.lignes.length, 0) : 0

  return (
    <>
      <textarea
        className="field"
        aria-label="Plan au format JSON"
        placeholder="Colle ton plan ici"
        spellCheck={false}
        autoComplete="off"
        rows={8}
        value={json}
        onChange={(e) => {
          setJson(e.target.value)
          setRes(null)
        }}
      />
      {res && !res.ok && (
        <p className="banner" role="alert">
          {res.erreur} Rien n’a été modifié.
        </p>
      )}
      {res?.ok ? (
        <>
          <p role="status">
            Étapes : <strong>{res.plan.etapes.length}</strong> · Comptes : <strong>{compte}</strong> · Repères :{' '}
            <strong>{res.plan.reperes.length}</strong>
          </p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => {
              f.importer(res.plan)
              toast('Plan importé')
              onClose()
            }}
          >
            {f.plan ? 'Remplacer mon plan' : 'Enregistrer mon plan'}
          </button>
          {f.plan && <p className="meta">Les étapes déjà cochées le restent.</p>}
        </>
      ) : (
        <button type="button" className="btn btn--primary btn--block" disabled={!json.trim()} onClick={() => setRes(validerPlan(json))}>
          Vérifier
        </button>
      )}
    </>
  )
}

function Content({ f }: { f: Finances }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="grid-auto">
        <Accordion title="Que faire si…" items={f.plan?.reperes ?? []} />
        <Accordion title="Comprendre" items={f.plan?.explications ?? []} />
      </div>
      {!f.plan && <p className="muted">Aucun plan importé pour l’instant.</p>}
      <button type="button" className={`btn fin__start ${f.plan ? 'btn--secondary' : 'btn--primary'}`} onClick={() => setOpen(true)}>
        Importer mon plan
      </button>
      <AutoSetup f={f} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Importer mon plan">
        <Import f={f} onClose={() => setOpen(false)} />
      </Sheet>
    </>
  )
}

export function ReperesScreen() {
  return <Frame title="Repères">{(f) => <Content f={f} />}</Frame>
}
