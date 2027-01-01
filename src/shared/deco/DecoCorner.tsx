import { useToday } from '../lib/useToday'
import { bgOf } from './logic'
import { useDeco } from './useDeco'
import './deco.css'

/** Les deux émojis d'un fond de saison ou de fête, dans un coin de l'accueil. */
export function DecoCorner() {
  const { mine } = useDeco()
  const { emojis } = bgOf(mine, useToday())
  if (!emojis.length) return null
  return (
    <span className="deco-corner emoji" aria-hidden="true">
      {emojis.join('')}
    </span>
  )
}
