import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePerson, type Person } from '../../../shared/person'
import { Chip, Segment, cssVars } from '../../../shared/ui'
import { CATEGORIES } from '../data/demo'
import { eur, groupTrips, totalOf, tripStats, countryCoord, perDay, memoryLine } from '../logic'
import { Cover, OwnerTag, TripSticker, formatRange, shortMonth } from '../parts/bits'
import { globalBalanceText } from '../money'
import { TripMap } from '../parts/TripMap'
import { BASE, ScreenHead } from '../parts/common'
import { tripPath } from '../paths'
import { SheetImport } from '../parts/SheetImport'
import { TripSheet } from '../parts/TripSheet'
import { useCarnet } from '../store'
import type { Trip } from '../types'

type PersoFilter = 'tous' | Person

/** Voyages sans comptes à montrer : à venir, idées, mis de côté. */
function TripRows({ trips, note }: { trips: Trip[]; note: (t: Trip) => string }) {
  return (
    <div>
      {trips.map((t, i) => (
        <Link key={t.id} to={`${BASE}/voyages/${t.id}`} state={{ from: 'trips' }} className={i === 0 ? 'row row--first crow' : 'row crow'}>
          <TripSticker trip={t} size={34} />
          <div className="row__body">
            <div className="row__title ellipsis">{t.name}</div>
            <div className="meta">{note(t)}</div>
          </div>
          <span className="link-btn">Ouvrir ›</span>
        </Link>
      ))}
    </div>
  )
}

/** « Nos voyages » : à venir, idées, voyages passés avec leurs statistiques, mis de côté. */
export function TripsScreen() {
  const { me } = usePerson()
  const carnet = useCarnet()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'commun' | 'perso'>('commun')
  const [perso, setPerso] = useState<PersoFilter>('tous')
  const [stat, setStat] = useState<'cat' | 'pays'>('cat')
  const [view, setView] = useState<'list' | 'grid'>('list')

  const [adding, setAdding] = useState(false)
  const [importing, setImporting] = useState(false)
  const shown = carnet.trips
    .filter((t) => (tab === 'commun' ? t.owner === 'both' : t.owner !== 'both'))
    .filter((t) => tab === 'commun' || perso === 'tous' || t.owner === perso)
  // Seuls les voyages passés comptent dans les statistiques.
  const { upcoming, ideas, past: trips, shelved } = groupTrips(shown, new Date())
  const stats = tripStats(trips, carnet.expensesOf)
  const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`

  return (
    <div className="page carnet">
      <ScreenHead
        eyebrow="Carnet de voyage"
        title="Nos voyages"
        action={
          <button type="button" className="btn btn--surface btn--compact" onClick={() => setAdding(true)}>
            + Voyage
          </button>
        }
      />
      <button type="button" className="btn btn--outline btn--block" onClick={() => setImporting(true)}>
        Importer mon Excel
      </button>
      <Segment
        options={[
          { value: 'commun', label: 'Communs' },
          { value: 'perso', label: 'Perso' },
        ]}
        value={tab}
        onChange={setTab}
        className="seg-narrow"
        label="Voyages communs ou personnels"
      />
      {tab === 'perso' && (
        <div className="chips noscroll">
          {(['tous', me, me === 'alex' ? 'antoine' : 'alex'] as PersoFilter[]).map((p) => (
            <Chip key={p} active={perso === p} onClick={() => setPerso(p)}>
              {p === 'tous' ? 'Tous' : p === 'alex' ? 'Alex' : 'Antoine'}
            </Chip>
          ))}
        </div>
      )}

      {tab === 'commun' && (
        <div className="inset spread">
          <span>Solde de tous vos voyages</span>
          <strong>{globalBalanceText(carnet.trips, carnet.expensesOf)}</strong>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="card csection">
          <div className="eyebrow">À venir</div>
          <TripRows trips={upcoming} note={(t) => formatRange(t.start, t.end)} />
        </section>
      )}
      {ideas.length > 0 && (
        <section className="card csection">
          <div className="eyebrow">Idées</div>
          <TripRows trips={ideas} note={() => 'Sans dates'} />
        </section>
      )}

      <section className="card csection">
        <div className="spread">
          <div>
            <div className="eyebrow">En tout</div>
            <div className="cnum">{eur(stats.total)}</div>
          </div>
          <Segment
            size="sm"
            inline
            options={[
              { value: 'cat', label: 'Catégories' },
              { value: 'pays', label: 'Pays' },
            ]}
            value={stat}
            onChange={setStat}
            label="Répartition"
          />
        </div>
        <p className="meta">
          {plural(stats.trips, 'voyage')} · {stats.countries.length} pays · {plural(stats.continents, 'continent')} · {stats.days} j · {eur(perDay(stats.total, stats.days))} par jour
        </p>
        {stat === 'cat' ? (
          <>
            <div className="stackbar" aria-hidden="true">
              {CATEGORIES.map((c) => (
                <span key={c.id} className="swatch-bg" data-color={c.color} style={cssVars({ '--w': stats.byCategory[c.id] / (stats.total || 1) })} />
              ))}
            </div>
            <div className="legend">
              {CATEGORIES.map((c) => (
                <div key={c.id} className="legend__item">
                  <span className="catdot swatch-bg" data-color={c.color} />
                  <span className="row__body ellipsis">{c.name}</span>
                  <strong>{Math.round((stats.byCategory[c.id] / (stats.total || 1)) * 100)}&nbsp;%</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div>
            {stats.countries.some((c) => countryCoord(c.name)) && (
              <TripMap
                height={220}
                pins={stats.countries.flatMap((c, i) => {
                  const at = countryCoord(c.name)
                  return at ? [{ label: c.name, lon: at[0], lat: at[1], n: i + 1 }] : []
                })}
              />
            )}
            {stats.countries.map((g, i) => (
              <div key={g.name} className={i === 0 ? 'row row--first' : 'row'}>
                <div className="row__body">
                  <div className="row__title">{g.name}</div>
                  <div className="meta">
                    {g.continent} · {plural(g.count, 'voyage')}
                  </div>
                </div>
                <strong>{eur(g.amount)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="spread">
        <strong>Passés · {plural(trips.length, 'voyage')}</strong>
        <Segment
          size="sm"
          inline
          options={[
            { value: 'list', label: 'Liste' },
            { value: 'grid', label: 'Grille' },
          ]}
          value={view}
          onChange={setView}
          label="Affichage"
        />
      </div>

      {trips.length === 0 && <p className="muted">Aucun voyage passé pour l'instant. « + Voyage » avec d'anciennes dates en ajoute un.</p>}
      {view === 'list' ? (
        <div className="grid-auto carnet__grid">
          {trips.map((t) => (
            <Link key={t.id} to={`${BASE}/voyages/${t.id}`} state={{ from: 'trips' }} className="card card--click tripcard">
              <Cover color={t.color} emoji={t.emoji} rotate={t.rotate} className="tripcard__cover" />
              <span className="tripcard__body">
                <span className="spread">
                  <span className="ctitle">{t.name}</span>
                  <strong className="tripcard__total">{eur(totalOf(carnet.expensesOf(t)))}</strong>
                </span>
                <span className="meta">{formatRange(t.start, t.end)}</span>
                {memoryLine(t) && <span className="tripcard__memory">« {memoryLine(t)} »</span>}
                <OwnerTag owner={t.owner} />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="tripgrid">
          {trips.map((t) => (
            <Link key={t.id} to={`${BASE}/voyages/${t.id}`} state={{ from: 'trips' }} className="card card--click tripgrid__item">
              <Cover color={t.color} emoji={t.emoji} rotate={t.rotate} className="tripgrid__cover" />
              <span className="ctitle">{t.name}</span>
              <span className="meta">
                {shortMonth(t.start)} · {eur(totalOf(carnet.expensesOf(t)))}
              </span>
            </Link>
          ))}
        </div>
      )}
      {shelved.length > 0 && (
        <details className="card csection">
          <summary className="eyebrow">Archivés et annulés · {shelved.length}</summary>
          <TripRows trips={shelved} note={(t) => (t.state === 'annule' ? 'Annulé' : 'Archivé')} />
        </details>
      )}
      <TripSheet open={adding} onClose={() => setAdding(false)} onSaved={(id) => navigate(tripPath(id))} />
      <SheetImport open={importing} onClose={() => setImporting(false)} />
    </div>
  )
}
