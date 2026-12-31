import { Link } from 'react-router-dom'
import { logOut } from '../../lib/data'
import { latest } from '../../modules/recap/period'
import { useToday } from '../lib/useToday'
import { nameOf, usePerson } from '../person'
import { THEME_OPTIONS, useTheme } from '../theme'
import { Avatar, Segment, Sheet, SyncStatus } from '../ui'

/** Profil : thème de l'appareil, accès aux quêtes et aux récaps, déconnexion. */
export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me } = usePerson()
  const { pref, setPref } = useTheme()
  const recap = latest(useToday())

  return (
    <Sheet open={open} onClose={onClose} title="Mon profil">
      <div className="profile__id">
        <Avatar person={me} size={56} />
        <div>
          <div className="profile__name">{nameOf(me)}</div>
          <SyncStatus />
        </div>
      </div>

      <div className="stack stack--sm">
        <div className="eyebrow">Thème</div>
        <Segment options={THEME_OPTIONS} value={pref} onChange={setPref} label="Thème" />
        <p className="meta">« Auto » suit le réglage clair ou sombre de l'appareil.</p>
      </div>

      <Link to="/deco" className="btn btn--secondary btn--block" onClick={onClose}>
        🎨 Déco du QG
      </Link>
      <Link to="/quetes" className="btn btn--secondary btn--block" onClick={onClose}>
        🏁 Nos quêtes
      </Link>
      {recap && (
        <Link to={`/recap/${recap.key}`} className="btn btn--secondary btn--block" onClick={onClose}>
          🎁 Nos récaps
        </Link>
      )}
      <button
        type="button"
        className="btn btn--danger btn--block"
        onClick={() => {
          onClose()
          void logOut()
        }}
      >
        Se déconnecter
      </button>
    </Sheet>
  )
}
