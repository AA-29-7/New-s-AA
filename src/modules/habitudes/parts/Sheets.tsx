import { useEffect, useState } from 'react'
import { isoDate, parseIso } from '../../../shared/lib/dates'
import { PERSONS, nameOf, usePerson, type Person } from '../../../shared/person'
import { Avatar, Chip, Segment, Sheet, Sticker, Switch, STICKER_PALETTE, cx, useToast, type StickerColor } from '../../../shared/ui'
import { isDrink, sipOf } from '../drink'
import { canCheck, doneNow, periods, progressOf, streakOf, streaks, type Status } from '../logic'
import { useHabits, type HabitInput } from '../store'
import type { Habit, HabitType } from '../types'
import { EmojiGrid } from './EmojiGrid'
import { Streak } from './Streak'
import { Contribution, SubGoals } from './SubGoals'

const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
const STATUS_LABEL: Record<Status, string> = { success: 'Réussie ✓', failed: 'Ratée', covered: 'Ratée, joker', open: 'En cours', neutral: '—' }
const TYPE_LABEL: Record<HabitType, string> = { daily: 'Tous les jours', weekly: 'Par semaine', quantity: 'Quantité', goal: 'Objectif' }
const shortDate = (iso: string) => parseIso(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })

/** Dernières périodes (ou derniers ajouts pour un objectif), du plus récent au plus ancien. */
function History({ habit: h }: { habit: Habit }) {
  const store = useHabits()
  const checks = store.history[h.id] ?? {}
  const rows =
    h.type === 'goal'
      ? Object.keys(checks)
          .sort()
          .reverse()
          .slice(0, 14)
          .map((date) => ({
            key: date,
            label: shortDate(date),
            value: Object.entries(checks[date])
              .map(([p, n]) => `${nameOf(p as 'alex' | 'antoine')} ${n > 0 ? '+' : ''}${n}`)
              .join(' · '),
          }))
      : periods(h, checks, store.today)
          .slice(-14)
          .reverse()
          .map((p) => ({
            key: p.start,
            label: h.type === 'weekly' ? `Semaine du ${shortDate(p.start)}` : shortDate(p.start),
            value: STATUS_LABEL[p.status],
          }))
  return (
    <>
      <div className="eyebrow">Historique</div>
      <div>
        {rows.map((r, i) => (
          <div key={r.key} className={cx('row hhist', i === 0 && 'row--first')}>
            <span className="row__body">{r.label}</span>
            <span className="meta">{r.value}</span>
          </div>
        ))}
        {rows.length === 0 && <p className="meta">Rien pour l'instant.</p>}
      </div>
    </>
  )
}

/** Fiche d'une habitude. */
export function DetailSheet({
  habitId,
  onClose,
  onEdit,
  onOpen,
  onProgram,
}: {
  habitId: string | null
  onClose: () => void
  onEdit: (h: Habit) => void
  onOpen: (id: string) => void
  onProgram: (link: GoalLink) => void
}) {
  const { me, other } = usePerson()
  const store = useHabits()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  useEffect(() => setConfirm(false), [habitId])
  const h = store.habits.find((x) => x.id === habitId)
  if (!h) return null
  const checks = store.history[h.id] ?? {}
  const today = isoDate(store.today)
  const { current, best } = streakOf(h, checks, store.today)
  const cat = store.categoryOf(h)
  const common = h.owner === 'both'
  const editable = canCheck(h, me)
  const unit = h.type === 'weekly' ? 'sem' : 'j'

  return (
    <Sheet open onClose={onClose}>
      <div className="spread hdetail__head">
        <span className="hdetail__id">
          <Sticker emoji={h.emoji} color={store.colorOf(h)} size={56} rotate={-6} />
          <span>
            <span className="sheet__title hdetail__title">{h.nom}</span>
            <span className="meta">
              {cat ? `${cat.name} · ` : ''}
              {common ? 'Commune' : h.owner === me ? 'À moi' : `Chez ${nameOf(other)}`} · {TYPE_LABEL[h.type]}
              {h.type === 'weekly' ? ` (${h.cible}×)` : ''}
              {h.type === 'quantity' || h.type === 'goal' ? ` (${h.cible} ${h.unite ?? ''})` : ''}
            </span>
          </span>
        </span>
        <button type="button" className="btn btn--text" onClick={onClose}>
          Fermer
        </button>
      </div>
      {h.type !== 'goal' && (
        <div className="hstats hstats--2">
          <div className="inset">
            <div className="hstats__num">🔥 {current} {unit}</div>
            <div className="meta">série en cours</div>
          </div>
          <div className="inset">
            <div className="hstats__num">{best} {unit}</div>
            <div className="meta">record</div>
          </div>
        </div>
      )}
      {common && (
        <>
          <div className="hduo">
            {PERSONS.map((p) => {
              const done = doneNow(h, checks, today, p)
              return (
                <div key={p} className="hduo__p">
                  <span className="hduo__avatar">
                    <Avatar person={p} size={56} />
                    {h.type !== 'goal' && <span className={cx('hduo__badge', done && 'is-done')}>{done ? '✓' : '…'}</span>}
                  </span>
                  <strong>{nameOf(p)}</strong>
                  {h.type === 'goal' && <span className="meta">{progressOf(checks, p)} / {h.cible}</span>}
                </div>
              )
            })}
          </div>
          <p className="meta">Commune : réussie seulement si vous la faites tous les deux.</p>
        </>
      )}
      {h.type === 'goal' && <SubGoals goal={h} onOpen={onOpen} onProgram={(name, stepId) => onProgram({ goal: h, name, stepId })} />}
      {!editable && <p className="inset">Habitude d'{nameOf(other)} : visible, mais seul {nameOf(other)} peut la cocher.</p>}
      {editable && (
        <>
          <div className="spread">
            <span>
              <strong>Rappel</strong>
              <span className="meta hblock">Chaque jour à 7 h 30 — bientôt</span>
            </span>
            <Switch checked={h.reminder} onChange={(reminder) => store.updateHabit(h.id, { reminder })} label="Rappel (bientôt)" />
          </div>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => onEdit(h)}>
            Modifier
          </button>
        </>
      )}
      <History habit={h} />
      {editable && (
        <button
          type="button"
          className="btn btn--text"
          onClick={() => {
            if (!confirm) return setConfirm(true)
            store.archive(h)
            toast(`« ${h.nom} » archivée`)
            onClose()
          }}
        >
          {confirm ? 'Toucher encore pour archiver' : 'Archiver'}
        </button>
      )}
    </Sheet>
  )
}

/** Choix d'une couleur de la palette des gommettes. */
function Swatches({ value, onChange, size = 34 }: { value: StickerColor; onChange: (c: StickerColor) => void; size?: number }) {
  return (
    <div className="swatches">
      {STICKER_PALETTE.map((c) => (
        <button
          key={c}
          type="button"
          className={cx('swatch swatch-bg', c === value && 'is-active')}
          data-color={c}
          style={{ width: size, height: size }}
          aria-label={`Couleur ${c}`}
          aria-pressed={c === value}
          onClick={() => onChange(c)}
        />
      ))}
    </div>
  )
}

/** Nouvelle catégorie (commune aux deux personnes). */
export function NewCategorySheet({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: (id: string) => void }) {
  const store = useHabits()
  const [name, setName] = useState('')
  const [color, setColor] = useState<StickerColor>('sage')
  const [emoji, setEmoji] = useState('🧘')
  const ok = name.trim().length > 0
  useEffect(() => {
    if (open) setName('')
  }, [open])

  return (
    <Sheet open={open} onClose={onClose} title="Nouvelle catégorie" closeLabel="Annuler">
      <div className="hform__id">
        <Sticker emoji={emoji} color={color} size={52} rotate={-6} />
        <input className="field" placeholder="Nom de la catégorie" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="eyebrow">Couleur de la catégorie</div>
      <Swatches value={color} onChange={setColor} size={40} />
      <EmojiGrid value={emoji} onChange={setEmoji} />
      <button
        type="button"
        className="btn btn--primary btn--block"
        aria-disabled={!ok}
        onClick={() => {
          if (!ok) return
          const id = store.addCategory({ name: name.trim(), emoji, color })
          onCreated?.(id)
          onClose()
        }}
      >
        Créer la catégorie
      </button>
    </Sheet>
  )
}

/** Liste des catégories. */
export function CategoriesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useHabits()
  const [creating, setCreating] = useState(false)
  return (
    <>
      <Sheet open={open && !creating} onClose={onClose} title="Catégories">
        <p className="meta">Communes à Alex et Antoine. La couleur de la catégorie colore toutes ses habitudes.</p>
        <div>
          {store.categories.map((c, i) => {
            const n = store.habits.filter((h) => h.categoryId === c.id).length
            return (
              <div key={c.id} className={cx('row hcat', i === 0 && 'row--first')}>
                <span className="hcat__grip" aria-hidden="true">
                  ⋮⋮
                </span>
                <Sticker emoji={c.emoji} color={c.color} size={40} />
                <span className="row__body">
                  <span className="hcat__name">{c.name}</span>
                  <span className="meta hblock">
                    {n} habitude{n > 1 ? 's' : ''}
                  </span>
                </span>
              </div>
            )
          })}
        </div>
        <button type="button" className="btn btn--dashed btn--block hbtn-tall" onClick={() => setCreating(true)}>
          + Nouvelle catégorie
        </button>
      </Sheet>
      <NewCategorySheet open={open && creating} onClose={() => setCreating(false)} />
    </>
  )
}

/** Habitude en cours de création pour un objectif (depuis un sous-objectif ou non). */
export interface GoalLink {
  goal: Habit
  name: string
  stepId?: string
}

/** Création ou modification d'une habitude (type et appartenance figés après la création). */
export function HabitFormSheet({
  open,
  onClose,
  habit,
  initialType = 'daily',
  link,
}: {
  open: boolean
  onClose: () => void
  habit?: Habit
  initialType?: HabitType
  link?: GoalLink
}) {
  const { me, other } = usePerson()
  const store = useHabits()
  const toast = useToast()
  const [type, setType] = useState<HabitType>('daily')
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🧘')
  const [color, setColor] = useState<StickerColor>('sage')
  const [shared, setShared] = useState<'me' | 'both'>('me')
  const [categoryId, setCategoryId] = useState('')
  const [target, setTarget] = useState('')
  const [unit, setUnit] = useState('')
  const [sip, setSip] = useState('')
  const [days, setDays] = useState<boolean[]>(Array(7).fill(false))
  const [deadline, setDeadline] = useState('')
  const [reminder, setReminder] = useState(false)
  const [newCat, setNewCat] = useState(false)
  const [apport, setApport] = useState(0)
  const cat = store.categories.find((c) => c.id === categoryId)
  const cible = Number(target.replace(',', '.'))
  const targetOk = type === 'daily' || (type === 'weekly' ? Number.isInteger(cible) && cible >= 1 && cible <= 7 : cible > 0)
  const ok = name.trim().length > 0 && targetOk
  // Le formulaire sert aux deux : ses textes suivent le type choisi.
  const goal = type === 'goal'

  useEffect(() => {
    if (!open) return
    setType(habit?.type ?? initialType)
    setName(habit?.nom ?? link?.name ?? '')
    setApport(0)
    setEmoji(habit?.emoji ?? '🧘')
    setColor(habit?.color ?? 'sage')
    setShared((habit ?? link?.goal)?.owner === 'both' ? 'both' : 'me')
    setCategoryId(habit?.categoryId ?? '')
    setTarget(habit?.cible != null ? String(habit.cible) : (habit?.type ?? initialType) === 'weekly' ? '3' : '')
    setUnit(habit?.unite ?? '')
    setSip(habit?.pas ? String(habit.pas) : '')
    setDays(habit?.joursSouhaites ?? Array(7).fill(false))
    setDeadline(habit?.echeance ?? '')
    setReminder(habit?.reminder ?? false)
  }, [open])

  const save = () => {
    if (!ok) return
    const input: HabitInput = {
      type,
      nom: name.trim(),
      emoji,
      color,
      categoryId,
      owner: shared === 'me' ? me : 'both',
      reminder,
      cible: type === 'daily' ? undefined : cible,
      unite: type === 'quantity' || type === 'goal' ? unit.trim() : undefined,
      joursSouhaites: type === 'weekly' ? days : undefined,
      // 0 = la valeur par défaut (25 cl) ; toujours écrit pour pouvoir y revenir.
      pas: type === 'quantity' && isDrink(unit) ? Math.max(0, Number(sip.replace(',', '.')) || 0) : undefined,
      echeance: type === 'goal' ? deadline : undefined,
    }
    if (link) {
      input.objectifId = link.goal.id
      input.apport = apport
    }
    if (habit) store.updateHabit(habit.id, input)
    else store.createHabit(input)
    // L'étape devenue habitude quitte la liste.
    const step = link?.stepId ? link.goal.etapes?.[link.stepId] : undefined
    if (link?.stepId && step) store.setStep(link.goal, link.stepId, { ...step, retire: true })
    toast(habit ? (goal ? 'Objectif modifié' : 'Habitude modifiée') : `« ${input.nom} » ${goal ? 'ajouté' : 'ajoutée'}`)
    onClose()
  }

  return (
    <>
      <Sheet open={open && !newCat} onClose={onClose} title={habit ? 'Modifier' : goal ? 'Nouvel objectif' : 'Nouvelle habitude'} closeLabel="Annuler">
        <input className="field field--accent" placeholder={goal ? "Nom de l'objectif" : "Nom de l'habitude"} aria-label="Nom" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="hform__id">
          <Sticker emoji={emoji} color={cat?.color ?? color} size={56} rotate={-6} />
          {cat ? <p className="meta">Le fond suit la catégorie « {cat.name} »</p> : <Swatches value={color} onChange={setColor} />}
        </div>
        <EmojiGrid value={emoji} onChange={setEmoji} />
        {!habit && (
          <>
            <div className="eyebrow">Type</div>
            <div className="chips chips--wrap">
              {(Object.keys(TYPE_LABEL) as HabitType[]).filter((t) => !link || t !== 'goal').map((t) => (
                <Chip
                  key={t}
                  className="chip--sunken"
                  active={type === t}
                  onClick={() => {
                    setType(t)
                    setTarget(t === 'weekly' ? '3' : '')
                  }}
                >
                  {TYPE_LABEL[t]}
                </Chip>
              ))}
            </div>
          </>
        )}
        {type !== 'daily' && (
          <div className="hform__target">
            <input
              className="field"
              type="number"
              inputMode="decimal"
              min="1"
              max={type === 'weekly' ? 7 : undefined}
              aria-label={type === 'weekly' ? 'Fois par semaine' : 'Cible'}
              placeholder={type === 'weekly' ? 'Fois par semaine' : 'Cible'}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
            {type === 'weekly' ? (
              <span className="meta">fois par semaine</span>
            ) : (
              <input className="field" placeholder="Unité (verres, livres…)" aria-label="Unité" value={unit} onChange={(e) => {
                // Passer de L à cl : l'ancien « par toucher » n'a plus de sens.
                if (sipOf({ unite: e.target.value }) !== sipOf({ unite: unit })) setSip('')
                setUnit(e.target.value)
              }} />
            )}
          </div>
        )}
        {type === 'quantity' && isDrink(unit) && (
          <div className="hform__target">
            <input
              className="field"
              type="number"
              inputMode="decimal"
              min="0"
              aria-label="Un toucher sur le verre ajoute"
              placeholder={String(sipOf({ unite: unit }))}
              value={sip}
              onChange={(e) => setSip(e.target.value)}
            />
            <span className="meta">{unit.trim()} par toucher sur le verre</span>
          </div>
        )}
        {type === 'weekly' && (
          <>
            <div className="eyebrow">Jours souhaités (facultatif)</div>
            <div className="hdays">
              {DAY_LETTERS.map((l, i) => (
                <button
                  key={i}
                  type="button"
                  className={cx('hdays__d', days[i] && 'is-on')}
                  aria-pressed={days[i]}
                  aria-label={DAY_NAMES[i]}
                  onClick={() => setDays((d) => d.map((x, k) => (k === i ? !x : x)))}
                >
                  {l}
                </button>
              ))}
            </div>
          </>
        )}
        {type === 'goal' && (
          <label className="meta">
            Date visée (facultatif)
            <input className="field" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </label>
        )}
        {link && (
          <>
            <p className="meta">Sous-objectif de « {link.goal.nom} ».</p>
            <Contribution apport={apport} unit={link.goal.unite ?? ''} onChange={setApport} />
          </>
        )}
        {!habit && !link && (
          <>
            <Segment
              options={[
                { value: 'me', label: 'À moi' },
                { value: 'both', label: 'Commune' },
              ]}
              value={shared}
              onChange={setShared}
              label="Pour qui"
            />
            <p className="meta">{shared === 'me' ? `Visible par ${nameOf(other)}, qui ne la coche pas.` : 'Réussie seulement si vous la faites tous les deux.'}</p>
          </>
        )}
        <div className="eyebrow">Catégorie</div>
        <div className="chips chips--wrap">
          <Chip className="chip--sunken" active={categoryId === ''} onClick={() => setCategoryId('')}>
            Aucune
          </Chip>
          {store.categories.map((c) => (
            <Chip key={c.id} className="chip--sunken" active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
              {c.emoji} {c.name}
            </Chip>
          ))}
          <Chip className="chip--dashed" onClick={() => setNewCat(true)}>
            + Nouvelle
          </Chip>
        </div>
        <div className="spread">
          <span>
            <strong>Rappel</strong>
            <span className="meta hblock">Chaque jour à 7 h 30 — bientôt</span>
          </span>
          <Switch checked={reminder} onChange={setReminder} label="Rappel (bientôt)" />
        </div>
        <button type="button" className="btn btn--primary btn--block" aria-disabled={!ok} onClick={save}>
          {habit ? 'Enregistrer' : goal ? "Créer l'objectif" : "Créer l'habitude"}
        </button>
      </Sheet>
      <NewCategorySheet open={open && newCat} onClose={() => setNewCat(false)} onCreated={setCategoryId} />
    </>
  )
}

export interface StreakList {
  kind: 'cur' | 'rec'
  person?: Person
}

/** « Séries en cours » / « Plus longues séries ». */
export function StreakListSheet({ list, onClose }: { list: StreakList | null; onClose: () => void }) {
  const store = useHabits()
  if (!list) return null
  const { kind, person } = list
  // Ouverte depuis les compteurs d'une personne : les mêmes habitudes qu'eux (en jours).
  const rows = store.habits
    .filter((h) => (person ? canCheck(h, person) && (h.type === 'daily' || h.type === 'quantity') : h.type !== 'goal'))
    .map((h) => {
      const s = streaks(periods(h, store.history[h.id] ?? {}, store.today))
      return { h, n: kind === 'rec' ? s.best : s.current }
    })
    .sort((a, b) => b.n * (b.h.type === 'weekly' ? 7 : 1) - a.n * (a.h.type === 'weekly' ? 7 : 1))
    .slice(0, 8)
  return (
    <Sheet open onClose={onClose} title={kind === 'rec' ? 'Plus longues séries' : 'Séries en cours'}>
      <div>
        {rows.map(({ h, n }, i) => (
          <div key={h.id} className={cx('row', i === 0 && 'row--first')}>
            <Sticker emoji={h.emoji} color={store.colorOf(h)} size={34} />
            <span className="row__body">
              <span className="row__title hblock">{h.nom}</span>
              <span className="meta">{h.owner === 'both' ? 'Commune' : nameOf(h.owner)}</span>
            </span>
            <Streak habit={h} n={n} accent={i === 0} />
          </div>
        ))}
      </div>
    </Sheet>
  )
}
