// `useBobine` appelé sans React : ses trois dépendances sont remplacées.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useBobine } from '../../src/modules/bobine/store'

const state = vi.hoisted(() => ({ loading: false, error: undefined as Error | undefined, upsert: vi.fn(async () => {}) }))

vi.mock('react', () => ({ useMemo: (f: () => unknown) => f() }))
vi.mock('../../src/shared/person', () => ({ usePerson: () => ({ me: 'alex' }) }))
vi.mock('../../src/lib/data', () => ({
  useScope: () => ({ hid: 'foyer', uid: 'aliceuid' }),
  useCollection: () => ({ docs: [], loading: state.loading, error: state.error }),
  useRepo: () => ({ upsert: state.upsert }),
}))

const title = { kind: 'movie' as const, tmdbId: 603, name: 'Matrix', poster: null, year: '1999' }
const sent = () => (state.upsert.mock.calls[0] as unknown[])[1]

beforeEach(() => {
  state.loading = false
  state.error = undefined
  state.upsert.mockClear()
})

describe('rate', () => {
  it('fiches chargées : cocher « vu » date du jour', () => {
    useBobine().rate(title, { seen: true })
    expect(sent()).toHaveProperty('seenOn')
  })

  it('fiches en cours de chargement : aucune date inventée', () => {
    state.loading = true
    useBobine().rate(title, { seen: true })
    expect(sent()).not.toHaveProperty('seenOn')
  })

  it('écoute en erreur : aucune date inventée, la date choisie passe', () => {
    state.error = new Error('refus')
    useBobine().rate(title, { seen: true })
    expect(sent()).not.toHaveProperty('seenOn')
    state.upsert.mockClear()
    useBobine().rate(title, { seen: true, seenOn: '2026-11-02' })
    expect(sent()).toMatchObject({ seenOn: '2026-11-02' })
  })

  it('« déjà vu » depuis la roue : enregistré sans date', () => {
    useBobine().rate(title, { seen: true, seenOn: null })
    expect(sent()).toMatchObject({ seen: true, seenOn: null })
  })
})

describe('ratingsError', () => {
  it('exposée quand la lecture des fiches a échoué', () => {
    expect(useBobine().ratingsError).toBe(false)
    state.error = new Error('refus')
    expect(useBobine().ratingsError).toBe(true)
  })
})
