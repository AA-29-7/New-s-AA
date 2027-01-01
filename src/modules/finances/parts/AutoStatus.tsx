import { Link } from 'react-router-dom'
import { isoDate } from '../../../shared/lib/dates'
import { useToday } from '../../../shared/lib/useToday'
import { dateLongue } from '../format'
import { ancien, JOURS_ANCIEN } from '../releve'
import type { Finances } from '../store'

const MESSAGES = {
  verrouille: 'Relevé automatique verrouillé sur cet appareil.',
  absent: 'Aucun relevé reçu pour l’instant.',
  illisible: 'Le dernier relevé est illisible avec ta clé. Attends le prochain envoi.',
}

/** État du relevé automatique ; rien tant que l'alimentation n'est pas configurée. */
export function AutoStatus({ f }: { f: Finances }) {
  const aujourdhui = isoDate(useToday())
  const { etat, releve, envoye } = f.auto
  if (etat === 'inactif' || etat === 'chargement' || etat === 'dechiffrement') return null

  return (
    <div className="inset fin__wide" role="status">
      {releve ? (
        <>
          <p>Mis à jour automatiquement le {dateLongue(isoDate(new Date(envoye!)))}.</p>
          {ancien(releve.date, aujourdhui) && (
            <p className="meta">
              ⚠️ Relevé ancien : il date du {dateLongue(releve.date)}, plus de {JOURS_ANCIEN} jours.
            </p>
          )}
        </>
      ) : (
        <p>
          {MESSAGES[etat as keyof typeof MESSAGES]}{' '}
          {etat === 'verrouille' && <Link to="/finances/reperes">Déverrouiller</Link>}
        </p>
      )}
    </div>
  )
}
