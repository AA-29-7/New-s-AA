import { describe, expect, it } from 'vitest'
import { newTrip } from '../../src/modules/carnet/logic'
import { dayGrid, keepsakeLock, pickMoments, sceneAt, stopsOf, storyboard, videoFormat } from '../../src/modules/carnet/keepsake'
import type { Photo, Pin } from '../../src/modules/carnet/types'

const trip = { ...newTrip('v', 'Monténégro', 'both', '2026-04-05', '2026-04-14'), memories: { alex: 'Le lac', antoine: 'Kotor' } }
const after = new Date(2026, 3, 20)
const pins: Pin[] = [
  ['Budva', 18.8, 42.3, { id: 'b', date: '2026-04-08' }],
  ['Podgorica', 19.3, 42.4, { id: 'p', date: '2026-04-06' }],
  ['Kotor', 18.77, 42.4, { id: 'k', date: '2026-04-09' }],
]
const photo = (id: string, extra: Partial<Photo> = {}): Photo => ({ id, data: 'data:image/jpeg;base64,AAAA', ...extra })

describe('déblocage de la vidéo et de l’affiche', () => {
  it('attend le retour', () => {
    expect(keepsakeLock(trip, 3, 'alex', new Date(2026, 3, 14))).toBe('Disponible au retour.')
    expect(keepsakeLock(newTrip('i', 'Idée', 'both'), 3, 'alex', after)).toBe('Disponible au retour.')
  })
  it('attend les deux souvenirs', () => {
    expect(keepsakeLock({ ...trip, memories: { alex: 'Le lac' } }, 3, 'alex', after)).toBe('Écrivez vos deux souvenirs préférés pour les débloquer.')
    expect(keepsakeLock({ ...trip, owner: 'alex', memories: {} }, 3, 'alex', after)).toBe('Écris ton souvenir préféré pour les débloquer.')
  })
  it('ne demande pas une saisie impossible', () => {
    expect(keepsakeLock({ ...trip, owner: 'alex', memories: {} }, 3, 'antoine', after)).toBe('Se débloque quand Alex aura écrit son souvenir.')
    expect(keepsakeLock({ ...trip, state: 'archive', memories: {} }, 3, 'alex', after)).toBe('Réactive le voyage pour écrire les souvenirs et les débloquer.')
  })
  it('attend au moins une photo', () => {
    expect(keepsakeLock(trip, 0, 'alex', after)).toBe('Ajoutez au moins une photo pour les débloquer.')
  })
  it('s’ouvre quand tout y est, y compris avec un ancien souvenir', () => {
    expect(keepsakeLock(trip, 1, 'alex', after)).toBeNull()
    expect(keepsakeLock({ ...trip, memories: undefined, memory: 'Ancien' }, 1, 'alex', after)).toBeNull()
  })
})

describe('étapes et moments forts', () => {
  const photos = [photo('libre'), photo('k1', { place: 'k' }), photo('p1', { place: 'p' }), photo('k2', { place: 'k', caption: 'La baie' }), photo('vide', { data: undefined })]

  it('suit les dates des étapes, avec la photo légendée en priorité', () => {
    expect(stopsOf(pins, photos).map((s) => [s.name, s.photo?.id])).toEqual([['Podgorica', 'p1'], ['Budva', undefined], ['Kotor', 'k2']])
  })
  it('prend d’abord une photo par étape, puis complète, sans doublon ni photo vide', () => {
    const m = pickMoments(pins, photos, 10)
    expect(m.map((x) => x.photo.id)).toEqual(['p1', 'k2', 'libre', 'k1'])
    expect(m.map((x) => x.title)).toEqual(['Podgorica', 'La baie', '', 'Kotor'])
    expect(pickMoments(pins, photos, 2).map((x) => x.photo.id)).toEqual(['p1', 'k2'])
  })
})

describe('déroulé de la vidéo', () => {
  it('enchaîne titre, parcours, photos, souvenirs et bilan en moins de 45 s', () => {
    const board = storyboard({ moments: 12, stops: 4, quotes: 2 })
    expect(board.scenes.map((s) => s.kind)).toEqual(['title', 'route', ...Array(10).fill('photo'), 'memories', 'end'])
    expect(board.duration).toBeGreaterThanOrEqual(30)
    expect(board.duration).toBeLessThanOrEqual(45)
  })
  it('saute le parcours et les souvenirs s’il n’y en a pas', () => {
    expect(storyboard({ moments: 1, stops: 1, quotes: 0 }).scenes.map((s) => s.kind)).toEqual(['title', 'photo', 'end'])
  })
  it('donne la scène et son avancement à un instant donné', () => {
    const { scenes } = storyboard({ moments: 2, stops: 0, quotes: 0 })
    expect(sceneAt(scenes, 0)).toMatchObject({ index: 0, progress: 0 })
    const middle = sceneAt(scenes, scenes[0].seconds + scenes[1].seconds / 2)
    expect(middle.index).toBe(1)
    expect(middle.progress).toBeCloseTo(0.5)
    expect(sceneAt(scenes, 999)).toMatchObject({ index: scenes.length - 1, progress: 1 })
  })
})

describe('format vidéo', () => {
  it('préfère le MP4, sinon le WebM, sinon rien', () => {
    expect(videoFormat((t) => t.startsWith('video/mp4'))?.ext).toBe('mp4')
    expect(videoFormat((t) => t.startsWith('video/webm'))?.ext).toBe('webm')
    expect(videoFormat(() => false)).toBeNull()
  })
})

describe('jours sur l’affiche', () => {
  it('tient sur une colonne, puis deux, et dit ce qui ne rentre pas', () => {
    expect(dayGrid(10, 400)).toMatchObject({ columns: 1, shown: 10, hidden: 0, height: 40 })
    expect(dayGrid(18, 400)).toMatchObject({ columns: 2, shown: 18, hidden: 0, perColumn: 9 })
    expect(dayGrid(40, 400)).toMatchObject({ columns: 2, shown: 25, hidden: 15, perColumn: 13 })
    expect(dayGrid(3, 400).height).toBe(46)
  })
})
