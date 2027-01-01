import type { Details, Filters, Kind, Title } from './types'

const API = 'https://api.themoviedb.org/3'
/** TMDb refuse les pages au-delà. */
const MAX_PAGE = 500

/** Les six abonnements, sous les noms que TMDb peut leur donner (les identifiants sont retrouvés à l'appel). */
const SUBSCRIPTIONS = new Set(
  [
    'Netflix',
    'Disney+', 'Disney Plus',
    'Canal+',
    'Apple TV+', 'Apple TV Plus', 'Apple TV',
    'HBO Max', 'Max',
    'Prime Video', 'Amazon Prime Video',
  ].map((n) => n.toLowerCase()),
)
const subscribed = (name: string) => SUBSCRIPTIONS.has(name.toLowerCase())

export class TmdbError extends Error {
  readonly reason: 'key' | 'offline' | 'server'
  constructor(reason: 'key' | 'offline' | 'server') {
    super(`TMDb : ${reason}`)
    this.name = 'TmdbError'
    this.reason = reason
  }
}

interface RawTitle {
  id: number
  title?: string
  name?: string
  poster_path?: string | null
  release_date?: string
  first_air_date?: string
}
type Provider = { provider_id: number; provider_name: string }
type Genre = { id: number; name: string }
interface RawDetails extends RawTitle {
  runtime?: number | null
  episode_run_time?: number[]
  last_episode_to_air?: { runtime?: number | null } | null
  genres: Genre[]
  'watch/providers'?: { results?: { FR?: { flatrate?: Provider[] } } }
}

const toTitle = (kind: Kind, r: RawTitle): Title => ({
  kind,
  tmdbId: r.id,
  name: r.title ?? r.name ?? '',
  poster: r.poster_path ?? null,
  year: (r.release_date ?? r.first_air_date ?? '').slice(0, 4),
})

export function createTmdb(key: string, fetcher: typeof fetch = fetch, random: () => number = Math.random) {
  async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    if (!key) throw new TmdbError('key')
    // Un jeton « v4 » (JWT) passe en en-tête, une clé « v3 » dans l'adresse.
    const bearer = key.startsWith('eyJ')
    const query = new URLSearchParams({ language: 'fr-FR', ...params, ...(bearer ? {} : { api_key: key }) })
    let response: Response
    try {
      response = await fetcher(`${API}${path}?${query}`, bearer ? { headers: { Authorization: `Bearer ${key}` } } : {})
    } catch {
      throw new TmdbError('offline')
    }
    if (response.status === 401) throw new TmdbError('key')
    if (!response.ok) throw new TmdbError('server')
    try {
      return (await response.json()) as T
    } catch {
      throw new TmdbError('server')
    }
  }

  async function providerIds(kind: Kind): Promise<number[]> {
    const { results } = await get<{ results: Provider[] }>(`/watch/providers/${kind}`, { watch_region: 'FR' })
    return results.filter((p) => subscribed(p.provider_name)).map((p) => p.provider_id)
  }

  return {
    providerIds,

    async genres(kind: Kind): Promise<Genre[]> {
      return (await get<{ genres: Genre[] }>(`/genre/${kind}/list`)).genres
    },

    /** Un titre au hasard parmi ceux des abonnements, ou null si les filtres ne donnent rien. */
    async draw({ kind, maxMinutes, genreId }: Filters): Promise<Title | null> {
      const ids = await providerIds(kind)
      // Sans identifiant, TMDb ignorerait le filtre et tirerait hors abonnements.
      if (!ids.length) return null
      const params: Record<string, string> = {
        watch_region: 'FR',
        with_watch_monetization_types: 'flatrate',
        with_watch_providers: ids.join('|'),
        include_adult: 'false',
      }
      if (maxMinutes !== null) params['with_runtime.lte'] = String(maxMinutes)
      if (genreId !== null) params.with_genres = String(genreId)
      const discover = (page: number) =>
        get<{ total_pages: number; results: RawTitle[] }>(`/discover/${kind}`, { ...params, page: String(page) })

      const first = await discover(1)
      const pages = Math.min(first.total_pages, MAX_PAGE)
      const page = 1 + Math.floor(random() * pages)
      const { results } = page > 1 ? await discover(page) : first
      return results.length ? toTitle(kind, results[Math.floor(random() * results.length)]) : null
    },

    /** Films et séries portant ce nom (tout TMDb, pas seulement les abonnements). */
    async search(text: string): Promise<Title[]> {
      const { results } = await get<{ results: (RawTitle & { media_type: string })[] }>('/search/multi', {
        query: text,
        include_adult: 'false',
      })
      return results.flatMap((r) => (r.media_type === 'movie' || r.media_type === 'tv' ? [toTitle(r.media_type, r)] : []))
    },

    async details(kind: Kind, id: number): Promise<Details> {
      const raw = await get<RawDetails>(`/${kind}/${id}`, { append_to_response: 'watch/providers' })
      const minutes = kind === 'movie' ? raw.runtime : (raw.episode_run_time?.[0] ?? raw.last_episode_to_air?.runtime)
      return {
        ...toTitle(kind, raw),
        minutes: minutes || null,
        genres: raw.genres.map((g) => g.name),
        providers: (raw['watch/providers']?.results?.FR?.flatrate ?? []).map((p) => p.provider_name).filter(subscribed),
      }
    },
  }
}
