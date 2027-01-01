import { describe, expect, it } from 'vitest'
import { createTmdb, TmdbError } from '../../src/modules/bobine/tmdb'

const providers = {
  results: [
    { provider_id: 8, provider_name: 'Netflix' },
    { provider_id: 337, provider_name: 'Disney Plus' },
    { provider_id: 381, provider_name: 'Canal+' },
    { provider_id: 350, provider_name: 'Apple TV+' },
    { provider_id: 1899, provider_name: 'Max' },
    { provider_id: 119, provider_name: 'Amazon Prime Video' },
    { provider_id: 2, provider_name: 'Apple TV Store' },
  ],
}
const movie = (id: number) => ({ id, title: `Film ${id}`, poster_path: `/${id}.jpg`, release_date: '1999-03-31' })

type Call = { url: URL; headers: Record<string, string> }
function fake(answer: (url: URL) => unknown, status = 200) {
  const calls: Call[] = []
  const fetcher = (async (input: string, init?: RequestInit) => {
    const url = new URL(input)
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> })
    return new Response(JSON.stringify(answer(url)), { status })
  }) as typeof fetch
  return { fetcher, calls }
}
const catalogue = (discover: (page: number) => unknown) => (url: URL) =>
  url.pathname.includes('/watch/providers/') ? providers : discover(Number(url.searchParams.get('page')))
const discovers = (calls: Call[]) => calls.filter((c) => c.url.pathname.includes('/discover/'))
const filters = { kind: 'movie' as const, maxMinutes: 90, genreId: 35 }
const reason = (r: string) => expect.objectContaining({ name: 'TmdbError', reason: r })

describe('abonnements', () => {
  it('retrouve les six par leur nom, région FR', async () => {
    const { fetcher, calls } = fake(() => providers)
    expect(await createTmdb('k', fetcher).providerIds('tv')).toEqual([8, 337, 381, 350, 1899, 119])
    expect(calls[0].url.pathname).toBe('/3/watch/providers/tv')
    expect(calls[0].url.searchParams.get('watch_region')).toBe('FR')
  })
})

describe('draw', () => {
  it('draw filtre par abonnement', async () => {
    const { fetcher, calls } = fake(catalogue(() => ({ total_pages: 1, results: [movie(603)] })))
    const title = await createTmdb('k', fetcher).draw(filters)
    expect(title).toEqual({ kind: 'movie', tmdbId: 603, name: 'Film 603', poster: '/603.jpg', year: '1999' })
    const url = discovers(calls)[0].url
    expect(url.pathname).toBe('/3/discover/movie')
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      language: 'fr-FR',
      watch_region: 'FR',
      with_watch_monetization_types: 'flatrate',
      with_watch_providers: '8|337|381|350|1899|119',
      'with_runtime.lte': '90',
      with_genres: '35',
    })
  })
  it('sans durée ni genre, ces filtres sont absents', async () => {
    const { fetcher, calls } = fake(catalogue(() => ({ total_pages: 1, results: [movie(1)] })))
    await createTmdb('k', fetcher).draw({ kind: 'movie', maxMinutes: null, genreId: null })
    const params = discovers(calls)[0].url.searchParams
    expect(params.has('with_runtime.lte')).toBe(false)
    expect(params.has('with_genres')).toBe(false)
  })
  it('tire une page puis un titre au hasard', async () => {
    const { fetcher, calls } = fake(catalogue((page) => ({ total_pages: 3, results: [movie(page * 10), movie(page * 10 + 1)] })))
    const title = await createTmdb('k', fetcher, () => 0.99).draw(filters)
    expect(discovers(calls).map((c) => c.url.searchParams.get('page'))).toEqual(['1', '3'])
    expect(title?.tmdbId).toBe(31)
  })
  it('draw renvoie null sans résultat', async () => {
    const { fetcher, calls } = fake(catalogue(() => ({ total_pages: 0, results: [] })))
    expect(await createTmdb('k', fetcher).draw(filters)).toBeNull()
    expect(discovers(calls)).toHaveLength(1)
  })
  it('draw ne dépasse pas la page 500', async () => {
    const { fetcher, calls } = fake(catalogue(() => ({ total_pages: 900, results: [movie(1)] })))
    await createTmdb('k', fetcher, () => 0.9999).draw(filters)
    expect(discovers(calls)[1].url.searchParams.get('page')).toBe('500')
  })
  it('ne tire rien si aucun abonnement n’est trouvé (jamais de tirage hors abonnements)', async () => {
    const { fetcher, calls } = fake(() => ({ results: [] }))
    expect(await createTmdb('k', fetcher).draw(filters)).toBeNull()
    expect(discovers(calls)).toHaveLength(0)
  })
})

describe('erreurs', () => {
  it('clé vide → TmdbError key, aucun appel', async () => {
    const { fetcher, calls } = fake(() => providers)
    const tmdb = createTmdb('', fetcher)
    for (const call of [tmdb.genres('movie'), tmdb.providerIds('movie'), tmdb.draw(filters), tmdb.search('a'), tmdb.details('tv', 1)])
      await expect(call).rejects.toEqual(reason('key'))
    await expect(tmdb.draw(filters)).rejects.toBeInstanceOf(TmdbError)
    expect(calls).toHaveLength(0)
  })
  it('401 → key', async () => {
    const { fetcher } = fake(() => ({}), 401)
    await expect(createTmdb('k', fetcher).genres('movie')).rejects.toEqual(reason('key'))
  })
  it('autre statut ou réponse illisible → server', async () => {
    const { fetcher } = fake(() => ({}), 503)
    await expect(createTmdb('k', fetcher).genres('movie')).rejects.toEqual(reason('server'))
    const html = (async () => new Response('<html>')) as typeof fetch
    await expect(createTmdb('k', html).genres('movie')).rejects.toEqual(reason('server'))
  })
  it('fetch rejeté → offline', async () => {
    const down = (async () => { throw new TypeError('Failed to fetch') }) as typeof fetch
    await expect(createTmdb('k', down).genres('movie')).rejects.toEqual(reason('offline'))
  })
})

describe('authentification', () => {
  const genres = { genres: [{ id: 35, name: 'Comédie' }] }
  it('clé commençant par eyJ → en-tête Bearer', async () => {
    const { fetcher, calls } = fake(() => genres)
    expect(await createTmdb('eyJabc', fetcher).genres('tv')).toEqual(genres.genres)
    expect(calls[0].headers.Authorization).toBe('Bearer eyJabc')
    expect(calls[0].url.searchParams.has('api_key')).toBe(false)
  })
  it('sinon api_key', async () => {
    const { fetcher, calls } = fake(() => genres)
    await createTmdb('abc123', fetcher).genres('movie')
    expect(calls[0].url.pathname).toBe('/3/genre/movie/list')
    expect(calls[0].url.searchParams.get('api_key')).toBe('abc123')
    expect(calls[0].headers.Authorization).toBeUndefined()
  })
})

describe('recherche et fiche', () => {
  it('search écarte les personnes', async () => {
    const { fetcher, calls } = fake(() => ({
      results: [
        { media_type: 'person', id: 1, name: 'Keanu Reeves' },
        { media_type: 'movie', ...movie(603) },
        { media_type: 'tv', id: 603, name: 'Série', poster_path: null, first_air_date: '' },
      ],
    }))
    expect(await createTmdb('k', fetcher).search('matrix')).toEqual([
      { kind: 'movie', tmdbId: 603, name: 'Film 603', poster: '/603.jpg', year: '1999' },
      { kind: 'tv', tmdbId: 603, name: 'Série', poster: null, year: '' },
    ])
    expect(calls[0].url.searchParams.get('query')).toBe('matrix')
  })
  it('details d’un film : durée, genres, abonnements FR seulement', async () => {
    const { fetcher, calls } = fake(() => ({
      ...movie(603),
      runtime: 136,
      genres: [{ id: 28, name: 'Action' }],
      'watch/providers': {
        results: {
          FR: {
            flatrate: [{ provider_name: 'Netflix' }, { provider_name: 'OCS' }],
            rent: [{ provider_name: 'Canal+' }],
          },
          US: { flatrate: [{ provider_name: 'Max' }] },
        },
      },
    }))
    expect(await createTmdb('k', fetcher).details('movie', 603)).toMatchObject({
      tmdbId: 603, minutes: 136, genres: ['Action'], providers: ['Netflix'],
    })
    expect(calls[0].url.searchParams.get('append_to_response')).toBe('watch/providers')
  })
  it('details d’une série : durée d’un épisode, sinon inconnue', async () => {
    const serie = (extra: object) => createTmdb('k', fake(() => ({ id: 1, name: 'S', genres: [], ...extra })).fetcher).details('tv', 1)
    expect((await serie({ episode_run_time: [42] })).minutes).toBe(42)
    expect((await serie({ episode_run_time: [], last_episode_to_air: { runtime: 55 } })).minutes).toBe(55)
    expect(await serie({ episode_run_time: [] })).toMatchObject({ minutes: null, providers: [] })
  })
})
