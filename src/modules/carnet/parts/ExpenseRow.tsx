import { cx } from '../../../shared/ui'
import { eur } from '../logic'
import type { Expense } from '../types'
import { CatDot } from './bits'

/** Une ligne de dépense ; la toucher permet de la corriger. */
export function ExpenseRow({ expense: e, first, offline, onEdit }: { expense: Expense; first: boolean; offline: boolean; onEdit?: () => void }) {
  const who = e.who === 'commun' ? 'Compte commun' : `Payé par ${e.who === 'alex' ? 'Alex' : 'Antoine'}`
  const share = e.who !== 'commun' && e.share !== undefined && e.share !== 0.5 ? ` · part d’Alex ${Math.round(e.share * 100)} %` : ''
  return (
    <button type="button" className={cx('row crow', first && 'row--first')} onClick={onEdit} disabled={!onEdit}>
      <CatDot cat={e.cat} />
      <div className="row__body">
        <div className="row__title ellipsis">{e.label}</div>
        <div className="meta">
          {who}
          {e.day && ` · ${e.day}`}
          {share}
          {e.orig && ` · ${e.orig.amount.toLocaleString('fr-FR')} ${e.orig.currency}`}
          {e.pending && offline ? ' · en attente d’envoi' : ''}
        </div>
        {e.note && <div className="meta ellipsis">{e.note}</div>}
      </div>
      <strong className="row__amount">{eur(e.amount)}</strong>
    </button>
  )
}
