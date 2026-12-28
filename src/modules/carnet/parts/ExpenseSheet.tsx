import { useEffect, useState } from 'react'
import { nameOf, otherOf, usePerson } from '../../../shared/person'
import { Segment, Sheet, Sticker, cx, useOnline, useToast } from '../../../shared/ui'
import { CATEGORIES, CATEGORY } from '../data/demo'
import { eur } from '../logic'
import { useCarnet } from '../store'
import { toEur } from '../money'
import type { CatId, Expense, Payer, Trip } from '../types'
import { shortDay } from './bits'

type Split = 'half' | 'alex' | 'antoine' | 'other'
const splitOf = (share: number): Split => (share === 0.5 ? 'half' : share === 1 ? 'alex' : share === 0 ? 'antoine' : 'other')

/** Feuille d'une dépense : ajout sans `expense`, correction ou suppression avec. */
export function ExpenseSheet({ trip, expense, open, onClose }: { trip: Trip; expense?: Expense; open: boolean; onClose: () => void }) {
  const { me } = usePerson()
  const carnet = useCarnet()
  const online = useOnline()
  const toast = useToast()
  const [amount, setAmount] = useState('')
  const [cat, setCat] = useState<CatId>(carnet.state.lastCat)
  const [who, setWho] = useState<Payer>(me)
  const [label, setLabel] = useState('')
  const [split, setSplit] = useState<Split>('half')
  const [percent, setPercent] = useState('50')
  const [foreign, setForeign] = useState(false)
  const [day, setDay] = useState('')
  const rate = trip.currency && trip.rate ? trip.rate : null

  // À chaque ouverture : la dépense à corriger, sinon la personne connectée paie et la dernière catégorie reste.
  useEffect(() => {
    if (!open) return
    const inForeign = !!expense?.orig && expense.orig.currency === trip.currency && !!rate
    setForeign(expense ? inForeign : !!rate)
    setAmount(expense ? String(inForeign ? expense.orig!.amount : expense.amount).replace('.', ',') : '')
    setLabel(expense?.label ?? '')
    setWho(expense?.who ?? me)
    setCat(expense?.cat ?? carnet.state.lastCat)
    setDay(expense?.day ?? shortDay())
    const share = expense?.share ?? 0.5
    setSplit(splitOf(share))
    setPercent(String(Math.round(share * 100)))
  }, [open, expense?.id])

  const value = parseFloat(amount.replace(',', '.')) || 0
  const euros = foreign && rate ? toEur(value, rate) : value
  const share = split === 'half' ? 0.5 : split === 'alex' ? 1 : split === 'antoine' ? 0 : Math.min(100, Number(percent) || 0) / 100
  const help =
    who === 'commun'
      ? 'Sort du compte commun. Ne change pas qui doit quoi.'
      : trip.owner !== 'both'
        ? 'Voyage perso : rien à partager.'
        : `${nameOf(otherOf(who))} doit ${eur(euros * (who === 'alex' ? 1 - share : share))} à ${nameOf(who)}.`

  const save = () => {
    if (!(value > 0)) {
      toast('Indique un montant')
      return
    }
    const fields = {
      cat,
      label: label.trim() || CATEGORY[cat].name,
      amount: euros,
      who,
      day: day.trim(),
      share,
      orig: foreign && rate ? { amount: value, currency: trip.currency! } : null,
    }
    if (expense) carnet.updateExpense(expense.id, fields)
    else carnet.addExpense(trip, fields)
    toast(`${expense ? 'Dépense corrigée' : `+${eur(euros)} · ${CATEGORY[cat].name}`}${online ? '' : ' · en attente d’envoi'}`)
    onClose()
  }
  const remove = () => {
    if (!expense) return
    carnet.removeExpense(expense.id)
    toast('Dépense supprimée')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={expense ? 'Modifier la dépense' : 'Nouvelle dépense'} closeLabel="Annuler">
      <p className="meta">Voyage : {trip.name}</p>
      <label className="amount">
        <span className="visually-hidden">Montant</span>
        <input
          className="amount__input"
          inputMode="decimal"
          autoFocus
          placeholder="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
        />
        <span className="amount__unit">{foreign && rate ? trip.currency : '€'}</span>
      </label>
      {rate && (
        <>
          <Segment
            options={[
              { value: 'foreign', label: trip.currency! },
              { value: 'eur', label: '€' },
            ]}
            value={foreign ? 'foreign' : 'eur'}
            onChange={(v) => setForeign(v === 'foreign')}
            label="Devise"
          />
          {foreign && value > 0 && <p className="meta">Soit {eur(euros)}.</p>}
        </>
      )}
      <div className="expcats">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={cx('expcat', c.id === cat && 'is-active')} aria-pressed={c.id === cat} onClick={() => setCat(c.id)}>
            <Sticker emoji={c.emoji} color={c.color} size={46} />
            <span>{c.name}</span>
          </button>
        ))}
      </div>
      <div className="stack stack--sm">
        <div className="eyebrow">Qui a payé ?</div>
        <Segment<Payer>
          options={[
            { value: 'alex', label: 'Alex' },
            { value: 'antoine', label: 'Antoine' },
            { value: 'commun', label: 'Compte commun' },
          ]}
          value={who}
          onChange={setWho}
          label="Qui a payé ?"
        />
        {who !== 'commun' && trip.owner === 'both' && (
          <>
            <div className="eyebrow">Pour qui ?</div>
            <Segment<Split>
              options={[
                { value: 'half', label: '50 / 50' },
                { value: 'alex', label: 'Alex' },
                { value: 'antoine', label: 'Antoine' },
                { value: 'other', label: 'Autre' },
              ]}
              value={split}
              onChange={setSplit}
              label="Pour qui ?"
            />
            {split === 'other' && (
              <label className="stack stack--sm">
                <span className="meta">Part d’Alex, en %</span>
                <input className="field" inputMode="numeric" value={percent} onChange={(e) => setPercent(e.target.value.replace(/\D/g, ''))} />
              </label>
            )}
          </>
        )}
        <p className="meta">{help}</p>
      </div>
      <input className="field" placeholder="Libellé (facultatif)" value={label} onChange={(e) => setLabel(e.target.value)} />
      {expense && (
        <label className="stack stack--sm">
          <span className="meta">Date</span>
          <input className="field" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
      )}
      <button type="button" className="btn btn--primary btn--block" aria-disabled={!(value > 0)} onClick={save}>
        {expense ? 'Enregistrer' : `Ajouter ${value > 0 ? eur(euros) : ''}`}
      </button>
      {expense && (
        <button type="button" className="btn btn--danger btn--block" onClick={remove}>
          Supprimer la dépense
        </button>
      )}
    </Sheet>
  )
}
