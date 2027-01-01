import { describe, expect, it } from 'vitest'
import { alreadySeen, badges, filmId, listFilms, nextBadge, parseTitleRoute, ratingId, seenBy, seenDate, titleKey, toRate, toWatchCount, weekStreak } from '../../src/modules/bobine/logic'
import type { Film, Kind, ListId, Rating } from '../../src/modules/bobine/types'
import type { Person } from '../../src/shared/people'

const rating = (person: Person, over: Partial<Rating> = {}): Rating => ({
  hid: 'h',
  ownerId: person,
  visibility: 'household',
  kind: 'movie' as Kind,
  tmdbId: 603,
  name: 'Matrix',
  person,
  seen: true,
  seenOn: '2027-01-01',
  stars: null,
  review: '',
  chosenAt: null,
  ...over,
})

describe('identifiants', () => {
  it('film 603 et série 603 distincts', () => {
    expect(titleKey('movie', 603)).toBe('movie-603')
    expect(titleKey('tv', 603)).toBe('tv-603')
    expect(filmId('commune', 'movie', 603)).toBe('commune_movie-603')
    expect(ratingId('movie', 603, 'uid1')).toBe('movie-603_uid1')
    expect(alreadySeen([rating('alex')], titleKey('tv', 603), 'duo', 'alex')).toBe(false)
  })
})

describe('alreadySeen', () => {
  it('solo ignore la coche de l’autre', () => {
    expect(alreadySeen([rating('antoine')], 'movie-603', 'solo', 'alex')).toBe(false)
    expect(alreadySeen([rating('alex')], 'movie-603', 'solo', 'alex')).toBe(true)
  })

  it('duo : une seule coche suffit', () => {
    expect(alreadySeen([rating('antoine')], 'movie-603', 'duo', 'alex')).toBe(true)
  })

  it('une fiche sans coche ne compte pas, et l’autre peut n’avoir aucune fiche', () => {
    expect(alreadySeen([rating('alex', { seen: false })], 'movie-603', 'duo', 'alex')).toBe(false)
    expect(alreadySeen([], 'movie-603', 'duo', 'alex')).toBe(false)
  })
})

describe('weekStreak', () => {
  // Vendredi 15 janvier 2027 ; sa semaine va du lundi 11 au dimanche 17.
  const today = new Date(2027, 0, 15)
  const on = (seenOn: string, person: Person = 'alex') => rating(person, { seenOn })

  it('série : 3 semaines d’affilée = 3', () => {
    expect(weekStreak([on('2027-01-11'), on('2027-01-10'), on('2026-12-28')], 'alex', today)).toBe(3)
  })

  it('un trou remet à zéro', () => {
    expect(weekStreak([on('2027-01-12'), on('2026-12-30'), on('2026-12-23')], 'alex', today)).toBe(1)
    expect(weekStreak([on('2027-01-03')], 'alex', today)).toBe(0)
  })

  it('la semaine en cours encore vide ne casse pas la série', () => {
    expect(weekStreak([on('2027-01-10'), on('2026-12-28')], 'alex', today)).toBe(2)
  })

  it('la semaine va du lundi au dimanche', () => {
    const sunday = new Date(2027, 0, 17, 23, 30)
    expect(weekStreak([on('2027-01-11'), on('2027-01-10')], 'alex', sunday)).toBe(2)
  })

  it('ignore l’autre, les fiches sans coche et sans date', () => {
    const ratings = [on('2027-01-12', 'antoine'), rating('alex', { seen: false }), rating('alex', { seenOn: null })]
    expect(weekStreak(ratings, 'alex', today)).toBe(0)
  })
})

describe('badges', () => {
  it('paliers atteints parmi 1, 10, 25, 50', () => {
    expect(badges(0)).toEqual([])
    expect(badges(1)).toEqual([1])
    expect(badges(26)).toEqual([1, 10, 25])
    expect(badges(50)).toEqual([1, 10, 25, 50])
  })
})

describe('seenDate', () => {
  it('cocher « vu » sans date met la date du jour, en heure locale', () => {
    expect(seenDate({ seen: true }, undefined, new Date(2027, 0, 1, 23, 30))).toBe('2027-01-01')
  })

  it('une date déjà écrite est gardée, une date choisie l’emporte', () => {
    const previous = rating('alex', { seenOn: '2026-12-24' })
    const now = new Date(2027, 0, 1)
    expect(seenDate({ seen: true }, previous, now)).toBeUndefined()
    expect(seenDate({ seen: true, seenOn: '2026-11-02' }, previous, now)).toBe('2026-11-02')
  })

  it('recocher après avoir décoché garde la date déjà écrite', () => {
    expect(seenDate({ seen: true }, rating('alex', { seen: false, seenOn: '2026-12-24' }), new Date(2027, 0, 1))).toBeUndefined()
  })

  it('« vu » sans date demandé explicitement : aucune date n’est inventée', () => {
    expect(seenDate({ seen: true, seenOn: null }, undefined, new Date(2027, 0, 1))).toBeNull()
  })

  it('sans toucher à la coche, rien n’est ajouté', () => {
    expect(seenDate({ stars: 4 }, undefined, new Date(2027, 0, 1))).toBeUndefined()
  })
})

const film = (list: ListId, tmdbId: number, name: string): Film => ({
  id: filmId(list, 'movie', tmdbId),
  hid: 'h',
  ownerId: list === 'commune' ? null : list,
  visibility: 'household',
  kind: 'movie',
  tmdbId,
  name,
  poster: null,
  year: '1999',
  list,
})
const names = (films: Film[]) => films.map((f) => f.name)

describe('listes', () => {
  const films = [film('commune', 2, 'Zodiac'), film('commune', 1, 'Amélie'), film('alex', 1, 'Amélie'), film('antoine', 2, 'Zodiac')]

  it('une liste ne montre que ses titres, par ordre alphabétique', () => {
    expect(names(listFilms(films, [], 'commune', false))).toEqual(['Amélie', 'Zodiac'])
  })

  it('commune : « vu » dès que l’un des deux l’a vu', () => {
    const ratings = [rating('antoine', { tmdbId: 1 })]
    expect(seenBy(ratings, 'movie-1', 'commune')).toBe(true)
    expect(names(listFilms(films, ratings, 'commune', true))).toEqual(['Amélie'])
    expect(names(listFilms(films, ratings, 'commune', false))).toEqual(['Zodiac'])
  })

  it('liste perso : seule la coche de son propriétaire compte', () => {
    const ratings = [rating('antoine', { tmdbId: 1 })]
    expect(names(listFilms(films, ratings, 'alex', true))).toEqual([])
    expect(names(listFilms(films, [rating('antoine', { tmdbId: 2 })], 'antoine', true))).toEqual(['Zodiac'])
  })

  it('à noter : mes titres choisis et pas encore vus, le dernier choisi d’abord', () => {
    const ratings = [
      rating('alex', { tmdbId: 1, seen: false, chosenAt: 10 }),
      rating('alex', { tmdbId: 2, seen: false, chosenAt: 20 }),
      rating('alex', { tmdbId: 3, seen: true, chosenAt: 30 }),
      rating('alex', { tmdbId: 4, seen: false }),
      rating('antoine', { tmdbId: 5, seen: false, chosenAt: 40 }),
    ]
    expect(toRate(ratings, 'alex').map((r) => r.tmdbId)).toEqual([2, 1])
  })
})

describe('parseTitleRoute', () => {
  it('lit le genre et le numéro d’une adresse de fiche', () => {
    expect(parseTitleRoute('movie', '603')).toEqual({ kind: 'movie', tmdbId: 603 })
    expect(parseTitleRoute('tv', '1399')).toEqual({ kind: 'tv', tmdbId: 1399 })
  })
  it('refuse un genre ou un numéro invalide', () => {
    for (const [kind, id] of [['person', '1'], ['movie', '0'], ['movie', '-1'], ['movie', '1.5'], ['movie', '12abc'], ['tv', undefined]]) {
      expect(parseTitleRoute(kind, id)).toBeNull()
    }
  })
})

describe('nextBadge', () => {
  it('le premier palier pas encore atteint, rien après le dernier', () => {
    expect(nextBadge(0)).toBe(1)
    expect(nextBadge(1)).toBe(10)
    expect(nextBadge(26)).toBe(50)
    expect(nextBadge(50)).toBeUndefined()
  })
})

describe('toWatchCount', () => {
  const film = (list: ListId, tmdbId: number, kind: Kind = 'movie') =>
    ({ id: filmId(list, kind, tmdbId), hid: 'h', ownerId: null, visibility: 'household', kind, tmdbId, name: 'x', poster: null, year: '', list }) as Film & { id: string }

  it('commune et la mienne, non vus, un titre une seule fois', () => {
    const films = [film('commune', 1), film('alex', 1), film('alex', 2), film('commune', 3), film('antoine', 4), film('commune', 2, 'tv')]
    // Vu par l'autre : « vu » pour la commune seulement.
    const ratings = [rating('antoine', { tmdbId: 3 }), rating('alex', { tmdbId: 2 })]
    expect(toWatchCount(films, ratings, 'alex')).toBe(2)
  })
})
