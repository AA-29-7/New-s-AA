import { useMemo } from 'react'
import type { ModuleSummary } from '../../app/modules'
import { useCollection, useRepo, useScope } from '../../lib/data'
import { usePerson } from '../../shared/person'
import { filmId, ratingId, seenDate, toWatchCount } from './logic'
import type { Film, ListId, Rating, Title } from './types'

/** Écritures lancées sans attendre : hors connexion, la promesse ne se résout qu'au retour du réseau. */
const fire = (p: Promise<unknown>) => void p.catch((e) => console.error('Écriture refusée', e))

export type RatingPatch = Partial<Pick<Rating, 'seen' | 'seenOn' | 'stars' | 'review' | 'chosenAt'>>

export function useBobine() {
  const { me } = usePerson()
  const { uid } = useScope()
  const filmDocs = useCollection<Film>('films')
  const ratingDocs = useCollection<Rating>('filmRatings', { metadata: true })
  const filmsRepo = useRepo<Film>('films')
  const ratingsRepo = useRepo<Rating>('filmRatings')

  return useMemo(() => {
    // Un document incomplet (écriture partielle) est ignoré ou complété plutôt que de faire tomber l'appli.
    const films = filmDocs.docs.filter((f) => f.name)
    const ratings: Rating[] = ratingDocs.docs
      .filter((r) => r.name)
      .map((r) => ({ ...r, seen: r.seen ?? false, seenOn: r.seenOn ?? null, stars: r.stars ?? null, review: r.review ?? '', chosenAt: r.chosenAt ?? null }))
    return {
      me,
      loading: filmDocs.loading || ratingDocs.loading,
      films,
      ratings,
      /** Une lecture en échec ressemble à des fiches vides : les écrans bloquent alors la saisie. */
      ratingsError: Boolean(ratingDocs.error),

      /** Liste commune ou la mienne seulement ; l'identifiant fixe évite les doublons. */
      add(title: Title, list: ListId) {
        if (list !== 'commune' && list !== me) return
        const { kind, tmdbId, name, poster, year } = title
        const ownerId = list === 'commune' ? null : uid
        fire(filmsRepo.upsert(filmId(list, kind, tmdbId), { kind, tmdbId, name, poster, year, list, ownerId, visibility: 'household' }))
      },
      remove(id: string) {
        fire(filmsRepo.remove(id))
      },
      /** Ma fiche sur un titre : seuls les champs modifiés sont envoyés, les autres sont gardés. */
      rate(title: Title, patch: RatingPatch) {
        const { kind, tmdbId, name } = title
        const id = ratingId(kind, tmdbId, uid)
        // Tant que mes fiches ne sont pas lues, une date automatique pourrait écraser la vraie ;
        // un cache vide non confirmé (téléphone neuf hors connexion) ne dit rien non plus.
        const empty = ratingDocs.fromCache && ratingDocs.docs.length === 0
        const known = !ratingDocs.loading && !ratingDocs.error && !empty
        const seenOn = known ? seenDate(patch, ratingDocs.docs.find((r) => r.id === id), new Date()) : patch.seenOn
        // Firestore refuse les valeurs `undefined`.
        const changed = Object.fromEntries(Object.entries({ ...patch, seenOn }).filter(([, v]) => v !== undefined)) as RatingPatch
        fire(ratingsRepo.upsert(id, { ...changed, kind, tmdbId, name, person: me, ownerId: uid, visibility: 'household' }))
      },
    }
  }, [me, uid, filmDocs.docs, filmDocs.loading, ratingDocs.docs, ratingDocs.loading, ratingDocs.error, ratingDocs.fromCache, filmsRepo, ratingsRepo])
}

export type Bobine = ReturnType<typeof useBobine>

/** Carte de l'accueil. */
export function useBobineSummary(): ModuleSummary {
  const { loading, ratingsError, films, ratings, me } = useBobine()
  // Sans les fiches, les titres vus seraient comptés « à voir » : mieux vaut ne rien annoncer.
  const count = loading || ratingsError ? 0 : toWatchCount(films, ratings, me)
  return { title: 'Lancer la roue', note: count ? `${count} à voir` : undefined }
}
