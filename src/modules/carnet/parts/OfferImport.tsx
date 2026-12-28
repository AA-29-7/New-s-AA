import { useState } from 'react'
import { Sheet, useToast } from '../../../shared/ui'
import { offersPrompt, parseOffers } from '../offers'
import { useCarnet } from '../store'

/** Demande à copier dans Claude, puis réponse à coller. */
export function OfferImport({ open, onClose }: { open: boolean; onClose(): void }) {
  const carnet = useCarnet()
  const toast = useToast()
  const [wish, setWish] = useState('')
  const [pasted, setPasted] = useState('')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(offersPrompt(carnet.state.origin, wish, new Date()))
      toast('Demande copiée : colle-la dans Claude')
    } catch {
      toast('Copie impossible sur cet appareil')
    }
  }
  const add = () => {
    try {
      const { offers, rejected } = parseOffers(pasted, Date.now())
      carnet.addOffers(offers)
      toast(`${offers.length} offre${offers.length > 1 ? 's' : ''} ajoutée${offers.length > 1 ? 's' : ''}${rejected ? ` · ${rejected} ignorée(s)` : ''}`)
      setPasted('')
      onClose()
    } catch (e) {
      toast((e as Error).message)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Chercher des offres">
      <p className="meta">1. Copie la demande et colle-la dans Claude. 2. Colle ici sa réponse.</p>
      <input className="field" placeholder="Votre envie (facultatif)" value={wish} onChange={(e) => setWish(e.target.value)} />
      <button type="button" className="btn btn--secondary btn--block" onClick={() => void copy()}>
        Copier la demande
      </button>
      <textarea className="field" rows={5} placeholder="Réponse de Claude" value={pasted} onChange={(e) => setPasted(e.target.value)} />
      <button type="button" className="btn btn--primary btn--block" onClick={add}>
        Ajouter les offres
      </button>
    </Sheet>
  )
}
