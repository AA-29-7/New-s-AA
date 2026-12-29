import { useState } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Chip, OwnerDots, Sticker, cssVars, cx, useIsDesktop, useOnline, useToast } from '../../../shared/ui'
import { CATEGORIES } from '../data/demo'
import { balance, balanceText, budgetBounds, budgetStatus, canPrepare, eur, isIdea, isPast, itineraryOf, totalOf, tripDays } from '../logic'
import { CatDot, Gauge, OwnerTag, formatRange, useConfetti } from '../parts/bits'
import { BASE, Soon } from '../parts/common'
import { CurrencyCard } from '../parts/CurrencyCard'
import { ExpenseRow } from '../parts/ExpenseRow'
import { ExpenseSheet } from '../parts/ExpenseSheet'
import { ImportSheet } from '../parts/ImportSheet'
import { Places } from '../parts/Places'
import { Preparation } from '../parts/Preparation'
import { Notebook } from '../parts/Notebook'
import { Photos } from '../parts/Photos'
import { TripActions } from '../parts/TripActions'
import { TripCover } from '../parts/Photos'
import { TripMap } from '../parts/TripMap'
import { TripSheet } from '../parts/TripSheet'
import { outstanding, overrun } from '../money'
import { pickSection, tripSections, type Section } from '../sections'
import { useCarnet } from '../store'
import type { Expense } from '../types'
import { usePerson } from '../../../shared/person'

const BACK: Record<string, { label: string; to: string }> = {
  home: { label: 'Accueil', to: BASE },
  trips: { label: 'Nos voyages', to: `${BASE}/voyages` },
}

/** Formes grises en attendant les données (jamais d'écran vide). */
function TripSkeleton() {
  return (
    <div className="page carnet" aria-busy="true">
      <div className="skeleton tripskeleton" />
      <div className="skeleton skeleton--row" />
      <div className="skeleton skeleton--row" />
    </div>
  )
}

/** Fiche d'un voyage : dépenses, itinéraire, souvenirs. */
export function TripScreen() {
  const { id } = useParams()
  const carnet = useCarnet()
  const trip = carnet.tripById(id)
  const desktop = useIsDesktop()
  const online = useOnline()
  const confetti = useConfetti()
  const toast = useToast()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const [going, setGoing] = useState(false)
  const [editing, setEditing] = useState<Expense>()
  const [importing, setImporting] = useState(false)
  const { me } = usePerson()

  if (carnet.loading) return <TripSkeleton />
  if (!trip) return <Navigate to={`${BASE}/voyages`} replace />

  const from = (location.state as { from?: string } | null)?.from ?? 'trips'
  const back = from === 'onsite' ? { label: 'Sur place', to: `${BASE}/voyages/${trip.id}/sur-place` } : (BACK[from] ?? BACK.trips)
  const expenses = carnet.expensesOf(trip)
  const total = totalOf(expenses)
  const { ideal, limit } = budgetBounds(trip)
  const status = budgetStatus(total, ideal, limit)
  const bal = balance(expenses)
  const due = Math.abs(outstanding(trip, expenses)) >= 1
  const over = overrun(trip, expenses)
  const shared = trip.owner === 'both'
  // Le voyage perso de l'autre se consulte sans pouvoir être géré.
  const canEdit = shared || trip.owner === me
  const prep = carnet.state.preps[trip.id]
  const itinerary = itineraryOf(trip, prep)
  const prepable = !!prep && canPrepare(trip, new Date(), me)
  // La section vient de l'adresse : revenir d'une étape ou changer de voyage retombe juste.
  const section = pickSection(params.get('section'), trip, prepable, new Date())
  const open = (s: Section) => setParams({ section: s }, { replace: true, state: location.state })
  const show = (s: Section) => desktop || section === s

  return (
    <div className="page carnet">
      <div className="spread">
        <Link to={back.to} className="link-btn link-btn--soft">
          ‹ {back.label}
        </Link>
        {canEdit ? (
          <TripActions trip={trip} />
        ) : (
          <span className="btn btn--secondary btn--compact" aria-disabled="true">
            Partager en lecture · <Soon />
          </span>
        )}
      </div>
      <TripCover trip={trip} />
      <header className="page__head stack stack--sm">
        <h1 className="chead__title">{trip.name}</h1>
        <p className="muted">
          {trip.country && `${trip.country} · `}
          {isIdea(trip) ? 'Une idée, sans dates' : `${formatRange(trip.start, trip.end)} · ${tripDays(trip)} j`}
          {trip.state && (trip.state === 'annule' ? ' · Annulé' : ' · Archivé')}
        </p>
        <div>
          <OwnerTag owner={trip.owner} />
        </div>
      </header>
      {canEdit && isIdea(trip) && !trip.state && (
        <button type="button" className="btn btn--primary btn--block" onClick={() => setGoing(true)}>
          On part !
        </button>
      )}
      {canEdit && !trip.state && !isIdea(trip) && !isPast(trip) && (
        <Link to={`${BASE}/voyages/${trip.id}/sur-place`} className="btn btn--primary btn--block">
          📍 Sur place
        </Link>
      )}
      {trip.comment && <p className="muted">{trip.comment}</p>}
      {trip.memory && (
        <div className="inset souvenir">
          <Sticker emoji="💛" color="honey" size={34} rotate={-4} />
          <div>
            <div className="eyebrow">Souvenir préféré</div>
            <p className="quote">« {trip.memory} »</p>
          </div>
        </div>
      )}

      {!desktop && (
        <div className="chips noscroll">
          {tripSections(prepable).map((s) => (
            <Chip key={s.id} active={section === s.id} onClick={() => open(s.id)}>
              {s.label}
            </Chip>
          ))}
        </div>
      )}

      {prepable && show('prep') && <Preparation key={trip.id} trip={trip} prep={prep} />}

      <div className="grid-auto carnet__grid">
        {show('dep') && (
          <div className="stack">
            <section className="card csection">
              <div className="spread">
                <div>
                  <div className="eyebrow">Dépenses</div>
                  <div className="cnum">{eur(total)}</div>
                </div>
                {trip.budgetSet && (
                  <strong className="status" data-level={status.level}>
                    {status.label}
                  </strong>
                )}
              </div>
              <div className="inset balance">
                <OwnerDots owner="both" />
                <strong>{balanceText(trip, expenses)}</strong>
              </div>
              {trip.budgetSet && <Gauge value={total} ideal={ideal} limit={limit} level={status.level} />}
              {over > 0 && <p className="banner">Budget dépassé de {eur(over)}.</p>}
              <div className="stack stack--sm">
                {CATEGORIES.map((c) => ({ c, v: totalOf(expenses.filter((e) => e.cat === c.id)) }))
                  .filter(({ v }) => v > 0)
                  .map(({ c, v }) => (
                    <div key={c.id} className="catline">
                      <CatDot cat={c.id} />
                      <span className="catline__name ellipsis">{c.name}</span>
                      <span className="catline__bar">
                        <span className="swatch-bg" data-color={c.color} style={cssVars({ '--w': v / (total || 1) })} />
                      </span>
                      <strong>{eur(v)}</strong>
                    </div>
                  ))}
              </div>
              <div>
                {expenses.length === 0 && <p className="muted">Rien pour l'instant. Le bouton + ajoute une dépense en deux gestes.</p>}
                {[...expenses].reverse().map((e, i) => (
                  <ExpenseRow key={e.id} expense={e} first={i === 0} offline={!online} onEdit={canEdit ? () => setEditing(e) : undefined} />
                ))}
              </div>
            </section>
            <section className="card csection">
              <div className="eyebrow">Qui a payé quoi</div>
              <div className="paid">
                <div className="paid__box person-tint" data-person="alex">
                  <span>Alex</span>
                  <strong>{trip.owner === 'antoine' ? '—' : eur(bal.paidByAlex)}</strong>
                </div>
                <div className="paid__box person-tint" data-person="antoine">
                  <span>Antoine</span>
                  <strong>{trip.owner === 'alex' ? '—' : eur(bal.paidByAntoine)}</strong>
                </div>
              </div>
              <p className="meta">Compte commun : {eur(bal.fromSavings)}. N'entre pas dans les remboursements.</p>
              <div className="inset">
                <div className="eyebrow">{!shared ? 'Voyage perso' : due ? 'Pour être quittes' : 'Comptes'}</div>
                <strong>{balanceText(trip, expenses)}</strong>
              </div>
              {canEdit && shared && due && (
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={() => {
                    carnet.settle(trip)
                    confetti()
                    toast('Comptes à zéro !')
                  }}
                >
                  Marquer comme réglé
                </button>
              )}
            </section>
            {canEdit && <CurrencyCard key={trip.id} trip={trip} />}
            {canEdit && (
              <button type="button" className="btn btn--outline btn--block" onClick={() => setImporting(true)}>
                Importer des dépenses
              </button>
            )}
          </div>
        )}

        {show('itin') && (
          <section className="card csection">
            <div className="eyebrow">Itinéraire</div>
            <div>
              {itinerary.length === 0 && <p className="muted">Rien de prévu pour l'instant.</p>}
              {itinerary.map((d, i) => (
                <div key={d.day} className={cx('row itin', i === 0 && 'row--first')}>
                  <strong className="itin__day">{d.day}</strong>
                  <span className="row__body">{d.text}</span>
                </div>
              ))}
            </div>
            {trip.pins.length > 0 && <TripMap pins={trip.pins.map(([label, lon, lat], i) => ({ label, lon, lat, n: i + 1 }))} />}
            <Places trip={trip} canEdit={canEdit} />
          </section>
        )}

        {show('souv') && (
          <section className="card csection">
            <div className="eyebrow">Souvenirs</div>
            <Photos trip={trip} canEdit={canEdit} />
            <hr className="sep" />
            <Notebook trip={trip} canEdit={canEdit} />
          </section>
        )}
      </div>

      {canEdit && (
        <button type="button" className="fab" onClick={() => setAdding(true)} aria-label="Ajouter une dépense">
          +
        </button>
      )}
      <TripSheet trip={trip} needDates open={going} onClose={() => setGoing(false)} />
      <ImportSheet trip={trip} expenses={expenses} open={importing} onClose={() => setImporting(false)} />
      <ExpenseSheet trip={trip} open={adding} onClose={() => setAdding(false)} />
      <ExpenseSheet trip={trip} expense={editing} open={!!editing} onClose={() => setEditing(undefined)} />
    </div>
  )
}
