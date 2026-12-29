import { useEffect, useState } from 'react'
import { useRepo } from '../../../lib/data'
import { usePerson } from '../../../shared/person'
import { Sheet, useToast } from '../../../shared/ui'
import { demoTrips, hasOwnContent } from '../demoCleanup'
import type { PhotoDoc } from '../docs'
import { canManage, eur } from '../logic'
import { datesOf, matchTrips, guessYears, parseWorkbook, planExpenses, tripDocId, type SheetTrip } from '../sheet'
import { readSheetFile } from '../sheetFile'
import { useCarnet } from '../store'
import { formatRange } from './bits'

type Read = { trips: SheetTrip[]; warnings: string[]; years: number[] }

/** « Importer mon Excel » : ajoute les voyages du classeur ou met à jour ceux déjà là, et efface la démonstration. */
export function SheetImport({ open, onClose }: { open: boolean; onClose(): void }) {
  const carnet = useCarnet()
  const { me } = usePerson()
  const toast = useToast()
  const photosRepo = useRepo<PhotoDoc>('tripPhotos')
  const [read, setRead] = useState<Read>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [skip, setSkip] = useState<Record<number, boolean>>({})
  /** Voyages fictifs : vrai = à effacer. */
  const [erase, setErase] = useState<Record<string, boolean>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const demo = demoTrips(carnet.trips).filter((t) => canManage(t, me))
  const demoIds = demo.map((t) => t.id).join()

  useEffect(() => {
    if (!open) return
    let live = true
    for (const t of demo) {
      void photosRepo
        .listEq({ tripId: t.id })
        .catch(() => null)
        .then((photos) => {
          if (!live) return
          // Photos illisibles : dans le doute, on garde.
          const own = !photos || hasOwnContent(t.id, carnet.expensesOf(t).map((e) => e.id), carnet.notebookPagesOf(t.id), photos)
          setTouched((s) => ({ ...s, [t.id]: own }))
          setErase((s) => (t.id in s ? s : { ...s, [t.id]: !own }))
        })
    }
    return () => {
      live = false
    }
  }, [open, demoIds])

  const choose = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError('')
    setRead(undefined)
    setSkip({})
    try {
      const { pages, centered } = await readSheetFile(file)
      const { trips, warnings } = parseWorkbook(pages, centered)
      if (!trips.length) throw new Error('Aucun voyage trouvé dans ce fichier.')
      setRead({ trips, warnings, years: guessYears(trips, new Date()) })
    } catch (e) {
      console.error('Lecture du classeur', e)
      setError((e as Error).message || 'Fichier illisible.')
    } finally {
      setBusy(false)
    }
  }

  // Les voyages fictifs ne sont jamais « mis à jour » : ils sont effacés à part.
  const real = carnet.trips.filter((t) => !demo.some((d) => d.id === t.id))
  const matches = read ? matchTrips(read.trips, read.years, real) : []
  const rows = (read?.trips ?? []).map((sheet, i) => {
    const existing = matches[i]
    const year = read!.years[i]
    const manual = existing ? planExpenses(existing.id, sheet.lines, carnet.expensesOf(existing)).manual : 0
    return { sheet, i, existing, year, manual, id: existing?.id ?? tripDocId(sheet, year) }
  })
  const chosen = rows.filter((r) => !skip[r.i])
  const badYear = chosen.some((r) => !r.existing && !(r.year >= 2000 && r.year <= 2100))
  const erased = demo.filter((t) => erase[t.id])

  const setYear = (i: number, value: string) => setRead((r) => r && { ...r, years: r.years.map((y, k) => (k === i ? Number(value) : y)) })

  const save = () => {
    for (const t of erased) void carnet.deleteTrip(t.id)
    carnet.importSheet(chosen.map((r) => ({ sheet: r.sheet, existing: r.existing, year: r.year })))
    const s = (n: number) => (n > 1 ? 's' : '')
    toast(
      [chosen.length && `${chosen.length} voyage${s(chosen.length)} importé${s(chosen.length)}`, erased.length && `${erased.length} fictif${s(erased.length)} effacé${s(erased.length)}`]
        .filter(Boolean)
        .join(' · '),
    )
    setRead(undefined)
    setErase({})
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Importer mon Excel" closeLabel="Annuler">
      <p className="meta">Le fichier Excel (.xlsx) ou son PDF. Il est lu sur ce téléphone. Réimporte-le quand tu veux : les voyages sont mis à jour, sans doublon.</p>
      <input type="file" accept=".xlsx,.pdf" disabled={busy} onChange={(e) => void choose(e.target.files?.[0])} />
      {busy && <p className="meta">Lecture…</p>}
      {error && <p className="banner" role="alert">{error}</p>}
      {read?.warnings.map((w) => (
        <p key={w} className="banner">{w}</p>
      ))}
      {rows.map((r) => (
        <div key={r.i} className="inset stack stack--sm">
          <label className="spread">
            <span>
              <input type="checkbox" checked={!skip[r.i]} onChange={(e) => setSkip((s) => ({ ...s, [r.i]: !e.target.checked }))} /> <strong>{r.sheet.name}</strong>
            </span>
            <strong>{eur(r.sheet.sum)}</strong>
          </label>
          {r.existing ? (
            <span className="meta">Mise à jour · {r.existing.start && formatRange(r.existing.start, r.existing.end)}</span>
          ) : (
            <label className="spread">
              <span className="meta">
                Nouveau · {r.year >= 2000 && r.year <= 2100 ? formatRange(datesOf(r.sheet, r.year).start, datesOf(r.sheet, r.year).end) : 'année à indiquer'}
              </span>
              <input className="field" type="number" inputMode="numeric" size={4} aria-label={`Année de ${r.sheet.name}`} value={r.year || ''} onChange={(e) => setYear(r.i, e.target.value)} />
            </label>
          )}
          {Math.abs(r.sheet.sum - r.sheet.total) >= 0.01 && (
            <span className="banner">
              Les lignes font {r.sheet.sum.toLocaleString('fr-FR')} €, le total du fichier {r.sheet.total.toLocaleString('fr-FR')} € : ce sont les lignes qui sont importées.
            </span>
          )}
          {r.sheet.lines.some((l) => l.who !== 'commun') && (
            <span className="meta">
              {r.sheet.lines.filter((l) => l.who !== 'commun').map((l) => `${l.name} : ${eur(l.amount)} avancés par ${l.who === 'alex' ? 'Alex' : 'Antoine'}`).join(' · ')}
            </span>
          )}
          {r.manual > 0 && <span className="meta">{r.manual} dépense(s) saisie(s) dans l'appli restent en plus : vérifie qu'il n'y a pas de doublon.</span>}
        </div>
      ))}
      {demo.length > 0 && (
        <fieldset className="stack stack--sm">
          <legend className="eyebrow">Voyages de démonstration à effacer</legend>
          {demo.map((t) => (
            <label key={t.id} className="row">
              <input type="checkbox" checked={!!erase[t.id]} onChange={(e) => setErase((s) => ({ ...s, [t.id]: e.target.checked }))} />
              <span className="row__body">
                {t.name}
                {touched[t.id] && <span className="meta"> · contient des ajouts, à vérifier</span>}
              </span>
            </label>
          ))}
          <p className="meta">L'effacement est définitif.</p>
        </fieldset>
      )}
      <button type="button" className="btn btn--primary btn--block" disabled={carnet.loading || busy || badYear || (chosen.length === 0 && erased.length === 0)} onClick={save}>
        {chosen.length === 0 && erased.length > 0 ? 'Effacer la démonstration' : erased.length > 0 ? 'Importer et effacer' : 'Importer'}
      </button>
    </Sheet>
  )
}
