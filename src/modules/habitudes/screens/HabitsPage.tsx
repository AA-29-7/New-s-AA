import { useState } from 'react'
import { isoDate, longDate } from '../../../shared/lib/dates'
import { usePerson } from '../../../shared/person'
import { QuestCard } from '../../../shared/quest/QuestCard'
import { Ring, Segment } from '../../../shared/ui'
import { doneOn, headline, todayHabits } from '../logic'
import { CategoriesSheet, DetailSheet, HabitFormSheet, StreakListSheet, type GoalLink, type StreakList } from '../parts/Sheets'
import { useHabits } from '../store'
import { GoalsTab } from './GoalsTab'
import { ScoresTab } from './ScoresTab'
import { TodayTab } from './TodayTab'
import type { Habit, HabitType } from '../types'

type Tab = 'today' | 'scores' | 'goals'
/** Formulaire ouvert : création d'un type donné, ou modification. */
type Form = { type: HabitType; link?: GoalLink } | { habit: Habit } | null

/** Page Habitudes : Aujourd'hui, Scores, Objectifs. */
export function HabitsPage() {
  const { me } = usePerson()
  const store = useHabits()
  const [tab, setTab] = useState<Tab>('today')
  const [detail, setDetail] = useState<string | null>(null)
  const [form, setForm] = useState<Form>(null)
  const [cats, setCats] = useState(false)
  const [streaks, setStreaks] = useState<StreakList | null>(null)
  const day = isoDate(store.today)
  const mine = todayHabits(store.habits, store.history, me, day, store.today)
  const done = mine.filter((h) => doneOn(h, store.history[h.id] ?? {}, day, me)).length

  return (
    <div className="page habits">
      <header className="page__head hhead">
        <div>
          <div className="eyebrow">{longDate()}</div>
          <h1 className="screen-title">Habitudes</h1>
        </div>
        <div className="hhead__right">
          <button type="button" className="btn btn--primary btn--compact only-desktop" onClick={() => setForm({ type: 'daily' })}>
            + Nouvelle habitude
          </button>
          <span className="hhead__line">{headline(mine.length - done)}</span>
          <Ring value={mine.length ? done / mine.length : 0}>
            {done} / {mine.length}
          </Ring>
        </div>
      </header>
      <Segment<Tab>
        options={[
          { value: 'today', label: 'Aujourd’hui' },
          { value: 'scores', label: 'Scores' },
          { value: 'goals', label: 'Objectifs' },
        ]}
        value={tab}
        onChange={setTab}
        className="hseg"
        label="Onglets"
      />
      {store.loading && (
        <div className="grid-auto hgrid" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card hgroup">
              <div className="skeleton skeleton--row" />
              <div className="skeleton skeleton--row hskeleton" />
            </div>
          ))}
        </div>
      )}
      {!store.loading && tab === 'today' && (
        <>
          <QuestCard />
          <TodayTab onOpen={setDetail} onCategories={() => setCats(true)} />
        </>
      )}
      {!store.loading && tab === 'scores' && <ScoresTab onStreaks={setStreaks} />}
      {!store.loading && tab === 'goals' && <GoalsTab onOpen={setDetail} onNew={() => setForm({ type: 'goal' })} />}

      <button type="button" className="fab only-mobile" onClick={() => setForm({ type: tab === 'goals' ? 'goal' : 'daily' })} aria-label="Nouvelle habitude">
        +
      </button>
      <DetailSheet
        habitId={detail}
        onClose={() => setDetail(null)}
        onEdit={(habit) => {
          setDetail(null)
          setForm({ habit })
        }}
        onOpen={setDetail}
        onProgram={(link) => {
          setDetail(null)
          setForm({ type: 'daily', link })
        }}
      />
      <HabitFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        habit={form && 'habit' in form ? form.habit : undefined}
        initialType={form && 'type' in form ? form.type : undefined}
        link={form && 'type' in form ? form.link : undefined}
      />
      <CategoriesSheet open={cats} onClose={() => setCats(false)} />
      <StreakListSheet list={streaks} onClose={() => setStreaks(null)} />
    </div>
  )
}
