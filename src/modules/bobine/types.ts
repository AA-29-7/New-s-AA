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
