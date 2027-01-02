import { useState } from 'react'
import { Sheet, useToast } from '../../shared/ui'
import type { VisionStore } from './store'

export function ImportSheet({ store, onClose }: { store: VisionStore; onClose: () => void }) {
  const [text, setText] = useState('')
  const toast = useToast()
  return (
    <Sheet open onClose={onClose} title="Importer">
      <p className="meta">Colle ton texte : mots, objectifs et étapes sont créés d’un coup. Ce qui existe déjà n’est pas recréé.</p>
      <textarea className="field vision__paste" rows={10} value={text} onChange={(e) => setText(e.target.value)} aria-label="Texte à importer" placeholder={'Mots: …\n#* Nom | Domaine | Date\n= Scène finale\n- une étape'} />
      <button
        type="button"
        className="btn btn--primary btn--block"
        disabled={store.loading || !text.trim()}
        onClick={() => {
          const added = store.importText(text)
          if (!added) return toast('Pas de connexion : réessaie quand le réseau revient.')
          if (!added.words && !added.objectives && !added.bosses) return toast('Rien de nouveau dans ce texte.')
          toast(`Ajoutés : ${added.objectives} objectif(s), ${added.words} mot(s), ${added.bosses} scène(s) finale(s).`)
          onClose()
        }}
      >
        Importer
      </button>
    </Sheet>
  )
}
