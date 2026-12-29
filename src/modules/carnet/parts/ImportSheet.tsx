import { useState } from 'react'
import { usePerson } from '../../../shared/person'
import { Sheet, useToast } from '../../../shared/ui'
import { IMPORT_PROMPT, decodeText, dedupe, parseImport } from '../importer'
import { eur, totalOf } from '../logic'
import { useCarnet } from '../store'
import type { Expense, Trip } from '../types'

/** Reprise de dépenses passées : fichier CSV, tableau collé ou réponse de Claude. */
export function ImportSheet({ trip, expenses, open, onClose }: { trip: Trip; expenses: Expense[]; open: boolean; onClose(): void }) {
  const carnet = useCarnet()
  const { me } = usePerson()
  const toast = useToast()
  const [text, setText] = useState('')
  const [settled, setSettled] = useState(true)

  let parsed: ReturnType<typeof parseImport> | null = null
  let error = ''
  if (text.trim()) {
    try {
      parsed = parseImport(text, me)
    } catch (e) {
      error = (e as Error).message
    }
  }
  const fresh = parsed ? dedupe(parsed.rows, expenses) : []
  const known = parsed ? parsed.rows.length - fresh.length : 0

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(IMPORT_PROMPT)
      toast('Demande copiée : colle-la dans Claude avec ton fichier')
    } catch {
      toast('Copie impossible sur cet appareil')
    }
  }
  const save = () => {
    carnet.importExpenses(trip, fresh, settled)
    toast(`${fresh.length} dépense${fresh.length > 1 ? 's' : ''} importée${fresh.length > 1 ? 's' : ''}`)
    setText('')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Importer des dépenses">
      <p className="meta">Excel ou Tricount : exporte en CSV ou copie le tableau avec sa ligne de titres. Capture ou relevé : passe par Claude.</p>
      <button type="button" className="btn btn--secondary btn--block" onClick={() => void copy()}>
        Copier la demande pour Claude
      </button>
      <input type="file" accept=".csv,.txt,.tsv,.json" onChange={(e) => void e.target.files?.[0]?.arrayBuffer().then((b) => setText(decodeText(b)))} />
      <textarea className="field" rows={6} placeholder="Colle ici le tableau ou la réponse de Claude" value={text} onChange={(e) => setText(e.target.value)} />
      {error && <p className="meta" role="alert">{error}</p>}
      {parsed && (
        <p className="meta">
          {fresh.length} à importer · {eur(totalOf(fresh as Expense[]))}
          {known > 0 && ` · ${known} déjà là`}
          {parsed.rejected > 0 && ` · ${parsed.rejected} ligne(s) ignorée(s), dont les remboursements`}
        </p>
      )}
      {parsed && fresh.length > 0 && (
        <p className="meta">
          {(['alex', 'antoine', 'commun'] as const)
            .map((who) => `${who === 'alex' ? 'Alex' : who === 'antoine' ? 'Antoine' : 'Compte commun'} ${eur(totalOf(fresh.filter((r) => r.who === who) as Expense[]))}`)
            .join(' · ')}
        </p>
      )}
      {parsed && parsed.unknownPayers > 0 && <p className="banner">{parsed.unknownPayers} payeur(s) non reconnu(s) : comptés comme payés par toi.</p>}
      {parsed && parsed.foreign > 0 && <p className="banner">{parsed.foreign} ligne(s) en devise étrangère ignorée(s) : convertis-les en euros.</p>}
      {trip.owner === 'both' && (
        <label className="row">
          <input type="checkbox" checked={settled} onChange={(e) => setSettled(e.target.checked)} />
          <span>Ces comptes sont déjà réglés</span>
        </label>
      )}
      <button type="button" className="btn btn--primary btn--block" disabled={fresh.length === 0} onClick={save}>
        Importer
      </button>
    </Sheet>
  )
}
