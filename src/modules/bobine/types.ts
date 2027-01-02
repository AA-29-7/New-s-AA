import type { BaseDoc } from '../../lib/data'
import type { Person } from '../../shared/people'

export type Kind = 'movie' | 'tv'

export interface Title {
  kind: Kind
  tmdbId: number
  name: string
  /** Chemin d'affiche TMDb (« /abc.jpg »), sans le domaine. */
  poster: string | null
  year: string
}

export interface Details extends Title {
  /** Durée du film, ou d'un épisode pour une série. */
  minutes: number | null
  genres: string[]
  /** Abonnements qui proposent le titre en France. */
  providers: string[]
}

export interface Filters {
  kind: Kind
  maxMinutes: number | null
  genreId: number | null
}

export type ListId = 'commune' | 'alex' | 'antoine'

/** Un titre dans une liste (collection `films`). */
export interface Film extends BaseDoc {
  kind: Kind
  tmdbId: number
  name: string
  poster: string | null
  year: string
  list: ListId
}

/** La fiche d'une personne sur un titre (collection `filmRatings`). */
export interface Rating extends BaseDoc {
  kind: Kind
  tmdbId: number
  name: string
  person: Person
  seen: boolean
  /** Date locale AAAA-MM-JJ. */
  seenOn: string | null
  stars: number | null
  review: string
  chosenAt: number | null
}
