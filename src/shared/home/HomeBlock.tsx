import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../ui'

/** Un bloc de l'accueil ; en mode Modifier, son contenu est inerte et il porte ses commandes. */
export function HomeBlock({
  id,
  label,
  size,
  editing,
  dragging,
  onRemove,
  onSize,
  handle,
  children,
}: {
  id: string
  label: string
  size?: 'petit' | 'bande'
  editing: boolean
  dragging: boolean
  onRemove?: () => void
  onSize: () => void
  handle: ButtonHTMLAttributes<HTMLButtonElement>
  children: ReactNode
}) {
  return (
    <div className={cx('home-block', size && `home-block--${size}`, editing && 'is-editing', dragging && 'is-dragging')} data-id={id}>
      <div className="hblock__body" data-label={label} inert={editing}>
        {children}
      </div>
      {editing && (
        <>
          {onRemove && (
            <button type="button" className="hblock__ctl hblock__remove" aria-label={`Retirer ${label}`} onClick={onRemove}>
              −
            </button>
          )}
          <div className="hblock__tools">
            {size && (
              <button type="button" className="hblock__ctl hblock__size" aria-label={`Taille de ${label} : ${size}. Changer`} onClick={onSize}>
                {size === 'bande' ? 'Bande' : 'Petit'}
              </button>
            )}
            <button type="button" className="hblock__ctl hblock__handle" aria-label={`Déplacer ${label}`} {...handle}>
              ⠿
            </button>
          </div>
        </>
      )}
    </div>
  )
}
