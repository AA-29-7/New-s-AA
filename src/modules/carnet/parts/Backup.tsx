import { useState } from 'react'
import { downloadJson, exportAll } from '../../../lib/data/export'
import { useScope } from '../../../lib/data/session'
import { useOnline, useToast } from '../../../shared/ui'
import { useCarnet } from '../store'

const MONTH = 30 * 24 * 3600 * 1000

/** « Télécharger mes données », avec un rappel tous les 30 jours. */
export function Backup() {
  const carnet = useCarnet()
  const scope = useScope()
  const toast = useToast()
  const online = useOnline()
  const [busy, setBusy] = useState(false)
  const last = carnet.state.exportedAt
  const late = carnet.trips.length > 0 && Date.now() - last > MONTH

  const download = async () => {
    // Hors ligne, la copie serait incomplète (photos jamais ouvertes sur ce téléphone).
    if (!online) {
      toast('Il faut du réseau pour une copie complète')
      return
    }
    setBusy(true)
    try {
      downloadJson(await exportAll(scope), `le-qg-${new Date().toISOString().slice(0, 10)}.json`)
      carnet.setPrefs({ exportedAt: Date.now() })
    } catch {
      toast('Téléchargement impossible : réessaie avec du réseau')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card csection">
      <div className="eyebrow">Sauvegarde</div>
      <p className="meta">
        {late ? 'Pense à sauvegarder : aucune copie depuis plus de 30 jours.' : last ? `Dernière copie le ${new Date(last).toLocaleDateString('fr-FR')}.` : 'Une copie de vos données sur cet appareil.'}
      </p>
      <button type="button" className={late ? 'btn btn--primary btn--block' : 'btn btn--outline btn--block'} disabled={busy} onClick={() => void download()}>
        Télécharger mes données
      </button>
    </section>
  )
}
