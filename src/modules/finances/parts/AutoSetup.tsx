import { useState } from 'react'
import { useScope } from '../../../lib/data'
import { useToast } from '../../../shared/ui'
import { creerCle, deverrouiller } from '../crypto'
import { garder, verrouiller } from '../keystore'
import type { Finances } from '../store'

const LONGUEUR_MIN = 14

// Pas de <form> : le navigateur n'est pas invité à retenir la phrase.
function Phrase({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="fin__field">
      <span className="row__title">{label}</span>
      <input
        type="password"
        className="field"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

function NewKey({ f, onDone }: { f: Finances; onDone: () => void }) {
  const { uid } = useScope()
  const toast = useToast()
  const [phrase, setPhrase] = useState('')
  const [encore, setEncore] = useState('')
  const [busy, setBusy] = useState(false)
  const differente = encore !== '' && encore !== phrase

  async function creer() {
    setBusy(true)
    try {
      const cle = await creerCle(phrase)
      const ouverte = await deverrouiller(cle, phrase)
      f.setCle(cle)
      await garder({ uid, ...ouverte })
      setPhrase('')
      setEncore('')
      onDone()
    } catch {
      toast('La clé n’a pas pu être créée')
    }
    setBusy(false)
  }

  return (
    <>
      <p className="banner">
        Cette phrase est irrécupérable. Si tu l’oublies, il faudra recréer une clé et attendre le relevé suivant.
      </p>
      <p className="meta">Au moins {LONGUEUR_MIN} caractères. Le mieux : 5 mots pris au hasard.</p>
      <Phrase label="Phrase secrète" value={phrase} onChange={setPhrase} />
      <Phrase label="La même, une seconde fois" value={encore} onChange={setEncore} />
      {differente && <p className="meta">Les deux saisies sont différentes.</p>}
      {f.horsLigne && <p className="meta">Connecte-toi à internet pour créer la clé.</p>}
      <button
        type="button"
        className="btn btn--primary btn--block"
        disabled={busy || f.horsLigne || phrase.length < LONGUEUR_MIN || encore !== phrase}
        onClick={creer}
      >
        {busy ? 'Création…' : 'Créer la clé'}
      </button>
    </>
  )
}

function Unlock({ f }: { f: Finances }) {
  const { uid } = useScope()
  const [phrase, setPhrase] = useState('')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  async function ouvrir() {
    setBusy(true)
    setError(false)
    try {
      await garder({ uid, ...(await deverrouiller(f.cle!, phrase)) })
      setPhrase('')
    } catch {
      setError(true)
    }
    setBusy(false)
  }

  return (
    <>
      <p className="meta">Cet appareil est verrouillé. Saisis ta phrase une fois.</p>
      <Phrase label="Phrase secrète" value={phrase} onChange={setPhrase} />
      {error && (
        <p className="banner" role="alert">
          Phrase incorrecte.
        </p>
      )}
      <button type="button" className="btn btn--secondary btn--block" disabled={busy || !phrase} onClick={ouvrir}>
        {busy ? 'Vérification…' : 'Déverrouiller'}
      </button>
    </>
  )
}

function Unlocked({ publique }: { publique: string }) {
  const toast = useToast()
  return (
    <>
      <p>✓ Cet appareil est déverrouillé.</p>
      <p className="meta">Clé publique à donner à la tâche planifiée :</p>
      <code className="inset fin__key">{publique}</code>
      <button
        type="button"
        className="btn btn--secondary btn--block"
        onClick={() =>
          navigator.clipboard.writeText(publique).then(
            () => toast('Clé copiée'),
            () => toast('Copie impossible : sélectionne la clé à la main'),
          )
        }
      >
        Copier
      </button>
      <button type="button" className="btn btn--text" onClick={() => void verrouiller()}>
        Verrouiller cet appareil
      </button>
    </>
  )
}

export function AutoSetup({ f }: { f: Finances }) {
  const [neuve, setNeuve] = useState(false)
  const { publique } = f.auto

  return (
    <section className="card stack stack--sm">
      <h2 className="eyebrow">Alimentation automatique</h2>
      {neuve ? (
        <>
          <NewKey f={f} onDone={() => setNeuve(false)} />
          <button type="button" className="btn btn--text" onClick={() => setNeuve(false)}>
            Annuler
          </button>
        </>
      ) : !f.cle ? (
        <>
          <p className="meta">Ton relevé arrive chiffré ; seuls tes appareils déverrouillés le lisent.</p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => setNeuve(true)}>
            Configurer
          </button>
        </>
      ) : (
        <>
          {publique ? <Unlocked publique={publique} /> : <Unlock f={f} />}
          <button type="button" className="btn btn--text" onClick={() => setNeuve(true)}>
            {publique ? 'Recréer une clé' : 'Phrase oubliée ? Recréer une clé'}
          </button>
        </>
      )}
    </section>
  )
}
