import { useEffect, useState } from 'react'
import { ouvrir, type CleEnregistree, type Enveloppe } from './crypto'
import { useCleLocale } from './keystore'
import { lireReleve, type Releve } from './releve'

export type EtatAuto = 'inactif' | 'chargement' | 'dechiffrement' | 'verrouille' | 'absent' | 'illisible' | 'ok'

/** Déchiffre le relevé en mémoire seulement : rien n'est écrit nulle part. */
export function useReleve(uid: string, cle: CleEnregistree | undefined, enveloppe: Enveloppe | undefined) {
  const locale = useCleLocale()
  const ouverte = cle && locale && locale.uid === uid && locale.publique === cle.publique ? locale : null
  const [lu, setLu] = useState<{ pour: string; releve: Releve | null } | null>(null)
  const pour = ouverte && enveloppe ? `${ouverte.publique}|${enveloppe.envoye}|${enveloppe.iv}` : null

  useEffect(() => {
    if (!pour) return setLu(null)
    let annule = false
    ouvrir(enveloppe!, ouverte!.privee)
      .then(lireReleve)
      .catch(() => null)
      .then((releve) => !annule && setLu({ pour, releve }))
    return () => {
      annule = true
    }
  }, [pour])

  const etat: EtatAuto = !cle
    ? 'inactif'
    : locale === undefined
      ? 'chargement'
      : !ouverte
        ? 'verrouille'
        : !enveloppe
          ? 'absent'
          : lu?.pour !== pour
            ? 'dechiffrement'
            : lu.releve
              ? 'ok'
              : 'illisible'

  return {
    etat,
    releve: etat === 'ok' ? lu!.releve : null,
    envoye: etat === 'ok' ? enveloppe!.envoye : null,
    /** Clé publique recalculée depuis la clé privée de cet appareil. */
    publique: ouverte?.publique ?? null,
  }
}
