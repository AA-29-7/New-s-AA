import { parsePlace } from '../../src/modules/carnet/places'
import { placeQuery } from '../../src/modules/carnet/places'
import { describe, expect, it } from 'vitest'
import { OFFERS } from './offers.fixture'
import { ROME_EXPENSES, TRIPS, blankPrep, blankSteps, lisbonPrep } from '../../src/modules/carnet/data/demo'
import {
  activeFilters,
  balance,
  balanceText,
  budgetStatus,
  gaugePosition,
  importResponse,
  matchesFilters,
  copyTrip,
  newLineLabel,
  onsiteTrip,
  itineraryOf,
  duplicatePrep,
  isPast,
  selectTrips,
  checkTripInput,
  groupTrips,
  newTrip,
  onsiteDocuments,
  onsiteProgram,
  regenerate,
  suggestedStep,
  totalOf,
  tripDays,
  tripStats,
  nextPageIndex,
  pageAt,
} from '../../src/modules/carnet/logic'
import { ownerUid, toTrip } from '../../src/modules/carnet/docs'
import type { Expense } from '../../src/modules/carnet/types'

const e = (who: Expense['who'], amount: number): Expense => ({ id: String(Math.random()), cat: 'resto', label: '', amount, who, day: '' })
const rome = TRIPS.find((t) => t.id === 'rome')!

describe('qui doit quoi', () => {
  it('ignore l’épargne commune et partage le reste en deux', () => {
    const b = balance(ROME_EXPENSES)
    expect(b.paidByAlex).toBe(429)
    expect(b.paidByAntoine).toBe(123)
    expect(b.fromSavings).toBe(520)
    expect(balanceText(rome, ROME_EXPENSES)).toBe('Antoine doit 153 € à Alex')
  })
  it('inverse le sens quand Antoine a plus payé', () => {
    expect(balanceText(rome, [e('antoine', 100)])).toBe('Alex doit 50 € à Antoine')
  })
  it('est quitte sous 1 € d’écart, ou une fois réglé', () => {
    expect(balanceText(rome, [e('alex', 10), e('antoine', 9.5)])).toBe('Vous êtes quittes')
    expect(balanceText({ ...rome, settled: true }, ROME_EXPENSES)).toBe('Vous êtes quittes')
  })
  it('n’a rien à partager pour un voyage perso', () => {
    expect(balanceText({ owner: 'alex' as const }, [e('alex', 100)])).toBe('Rien à partager')
  })
})

describe('budget', () => {
  it('situe le total par rapport à l’idéal et à la limite', () => {
    expect(budgetStatus(900, 1000, 1300).level).toBe('under')
    expect(budgetStatus(1072, 1000, 1300).label).toBe('72 € au-dessus de l’idéal')
    expect(budgetStatus(1400, 1000, 1300).level).toBe('overLimit')
  })
  it('plafonne la jauge à 115 % de la limite', () => {
    expect(gaugePosition(1150, 1000)).toBeCloseTo(1)
    expect(gaugePosition(5000, 1000)).toBe(1)
    expect(gaugePosition(575, 1000)).toBeCloseTo(0.5)
  })
})

describe('étapes de préparation', () => {
  it('suggère la première étape non validée', () => {
    expect(suggestedStep(lisbonPrep().steps)?.id).toBe('budget')
    expect(blankSteps()).toHaveLength(9)
  })
  it('régénère seulement les lignes non gardées', () => {
    const vols = lisbonPrep().steps.find((s) => s.id === 'vols')!
    vols.proposals[0][0].locked = true
    const next = regenerate(vols)
    expect(next.proposals[0][0].v).toBe(vols.proposals[0][0].v)
    expect(next.proposals[0][1].v).toBe('Lisbonne → CDG · lun. 30 · 16 h 10 → 19 h 40')
    expect(next.proposals[0][1].alts).toContain(vols.proposals[0][1].v)
  })
  it('importe une réponse « Libellé : valeur » sans toucher aux lignes gardées', () => {
    const step = lisbonPrep().steps.find((s) => s.id === 'logement')!
    step.proposals[0][2].locked = true
    const next = importResponse(step, '- Quartier : Graça\n- Logement : Studio\n- Prix : 300 €\nNote : 4,5 / 5')
    const v = next.proposals[0].map((l) => l.v)
    expect(v).toEqual(['Graça', 'Studio', '', '4,5 / 5'])
    expect(next.status).toBe('ia')
  })
})

describe('statistiques et Discover', () => {
  it('compte les jours, pays et continents', () => {
    expect(tripDays(rome)).toBe(5)
    const past = TRIPS.filter((t) => t.owner === 'both' && t.id !== 'lisbonne')
    const s = tripStats(past, (t) => (t.id === 'rome' ? ROME_EXPENSES : [{ id: t.id, cat: 'resto' as const, label: '', amount: t.total, who: 'commun' as const, day: '', at: 0 }]))
    expect(s.trips).toBe(5)
    expect(s.continents).toBe(2)
    expect(s.total).toBe(1072 + 1150 + 1890 + 980 + 1240)
  })
  it('filtre les offres', () => {
    const porto = OFFERS.find((o) => o.id === 1)!
    expect(matchesFilters(porto, { budget: ['200 €'], per: ['Pour deux'] })).toBe(false)
    expect(matchesFilters(porto, { budget: ['200 €'], per: ['Par personne'] })).toBe(true)
    expect(matchesFilters(porto, { mode: ['Train'] })).toBe(false)
    expect(activeFilters({ per: ['Pour deux'], zone: ['France'] })).toBe(1)
  })
})

describe('corrections de revue', () => {
  it('garde les chiffres en tête d’une valeur importée', () => {
    const step = lisbonPrep().steps.find((s) => s.id === 'logement')!
    const next = importResponse(step, '1. Graça\n2. Studio\n238 € pour deux')
    expect(next.proposals[0].map((l) => l.v).slice(0, 3)).toEqual(['Graça', 'Studio', '238 € pour deux'])
  })
  it('applique les filtres Quand et Visa', () => {
    const tokyo = OFFERS.find((o) => o.id === 7)!
    const etretat = OFFERS.find((o) => o.id === 5)!
    expect(matchesFilters(tokyo, { quand: ['Ce week-end'] })).toBe(false)
    expect(matchesFilters(etretat, { quand: ['Ce week-end'] })).toBe(true)
    expect(matchesFilters(tokyo, { quand: ["N'importe quand en mars"], visa: ['Sans visa uniquement'] })).toBe(true)
  })
})

describe('documents Firestore', () => {
  // Firestore refuse les tableaux de tableaux : aucun document semé ne doit en contenir.
  const nested = (v: unknown): boolean =>
    Array.isArray(v) ? v.some((x) => Array.isArray(x) || nested(x)) : v && typeof v === 'object' ? Object.values(v).some(nested) : false

  it('n’imbrique aucun tableau (voyages, préparation)', async () => {
    const { tripToDoc, prepDoc } = await import('../../src/modules/carnet/docs')
    for (const t of TRIPS) expect(nested(tripToDoc(t, null))).toBe(false)
    expect(nested(prepDoc(lisbonPrep(), 1))).toBe(false)
  })

  it('reconstruit une préparation à l’identique depuis son document', async () => {
    const { prepDoc, toPrep } = await import('../../src/modules/carnet/docs')
    const prep = lisbonPrep()
    const back = toPrep({ ...prepDoc(prep, 1), id: prep.id, hid: 'foyer', ownerId: null, visibility: 'household' })
    expect(back).toEqual(prep)
  })

  it('ne réécrit que les étapes modifiées', async () => {
    const { prepPatch } = await import('../../src/modules/carnet/docs')
    const before = lisbonPrep()
    const after = { ...before, steps: before.steps.map((s) => (s.id === 'dates' ? { ...s, status: 'wip' as const } : s)) }
    expect(Object.keys(prepPatch(before, after).steps ?? {})).toEqual(['dates'])
    expect(prepPatch(before, before)).toEqual({})
  })

  it('convertit les repères d’un voyage dans les deux sens', async () => {
    const { tripToDoc, toTrip } = await import('../../src/modules/carnet/docs')
    const rome = TRIPS.find((t) => t.id === 'rome')!
    const doc = tripToDoc(rome, null)
    expect(doc.pins[0]).toEqual({ label: 'Colisée', lon: 12.4922, lat: 41.8902 })
    expect(toTrip({ ...doc, id: 'rome', hid: 'foyer', visibility: 'household' }).pins).toEqual(rome.pins)
  })
})

describe('revue : écritures granulaires et voyages', () => {
  it('ne réécrit que la liste de valise modifiée', async () => {
    const { prepPatch } = await import('../../src/modules/carnet/docs')
    const before = lisbonPrep()
    const after = { ...before, pack: { ...before.pack, alex: before.pack.alex.map((i, k) => (k === 2 ? { ...i, done: true } : i)) } }
    expect(Object.keys(prepPatch(before, after).pack ?? {})).toEqual(['alex'])
  })

  it('ne réécrit que l’activité modifiée et la relit dans l’ordre', async () => {
    const { prepPatch, prepDoc, toPrep } = await import('../../src/modules/carnet/docs')
    const before = lisbonPrep()
    const after = { ...before, activities: before.activities.map((a, k) => (k === 1 ? { ...a, status: 2 as const } : a)) }
    expect(Object.keys(prepPatch(before, after).activities ?? {})).toEqual(['a1'])
    const back = toPrep({ ...prepDoc(before, 1), id: 'x', hid: 'foyer', ownerId: null, visibility: 'household' })
    expect(back.activities.map((a) => a.name)).toEqual(before.activities.map((a) => a.name))
  })

  it('choisit le prochain voyage, le dernier terminé et la frise', async () => {
    const { selectTrips } = await import('../../src/modules/carnet/logic')
    const today = new Date(2026, 10, 13)
    const s = selectTrips(TRIPS, today)
    expect(s.nextTrip?.id).toBe('lisbonne')
    expect(s.lastTrip?.id).toBe('rome')
    expect(s.friseTrips.map((t) => t.id)).toEqual(['rome', 'seville', 'cph', 'mrk', 'crozon'])
    // En plein voyage, il reste « prochain » ; une fois terminé, il passe dans l'historique.
    expect(selectTrips(TRIPS, new Date(2026, 10, 28)).nextTrip?.id).toBe('lisbonne')
    expect(selectTrips(TRIPS, new Date(2026, 11, 2)).nextTrip).toBeUndefined()
  })
})

describe('sur place, depuis la préparation', () => {
  const prep = blankPrep('v', 'Test')
  const set = (step: string, key: string, v: string) => {
    prep.steps.find((s) => s.id === step)!.proposals[0].find((l) => l.k === key)!.v = v
  }
  set('itin', 'Jour 2', 'Musée')
  set('docs', 'Assurance', 'n° 42')

  it('donne le programme du jour demandé', () => {
    expect(onsiteProgram(undefined, 1)).toEqual([])
    expect(onsiteProgram(prep, 2)).toEqual(['Musée'])
    expect(onsiteProgram(prep, 3)).toEqual([])
  })
  it('ne liste que les documents remplis', () => {
    expect(onsiteDocuments(undefined)).toEqual([])
    expect(onsiteDocuments(prep)).toEqual([{ label: 'Assurance', value: 'n° 42' }])
  })
})

describe('cycle de vie d’un voyage', () => {
  const today = new Date(2026, 11, 28)
  const trip = (id: string, start = '', end = '', state?: 'annule' | 'archive') => ({ ...newTrip(id, id, 'both', start, end), state })
  const idea = trip('idee')
  const soon = trip('bientot', '2027-03-25', '2027-04-02')
  const later = trip('plustard', '2027-06-01', '2027-06-05')
  const old = trip('ancien', '2025-05-01', '2025-05-04')
  const cancelled = trip('annule', '2027-01-10', '2027-01-12', 'annule')
  const archived = trip('archive', '2024-01-10', '2024-01-12', 'archive')
  const all = [later, idea, cancelled, old, archived, soon]

  it('refuse une saisie incomplète', () => {
    expect(checkTripInput('  ', '', '')).toBe('Indique une destination')
    expect(checkTripInput('Oslo', '2027-03-25', '')).toBe('Indique les deux dates')
    expect(checkTripInput('Oslo', '', '2027-03-25')).toBe('Indique les deux dates')
    expect(checkTripInput('Oslo', '2027-03-25', '2027-03-24')).toBe('Le retour est avant le départ')
    expect(checkTripInput('Oslo', '', '')).toBeNull()
    expect(checkTripInput('Oslo', '2027-03-25', '2027-03-25')).toBeNull()
  })
  it('classe les voyages', () => {
    const g = groupTrips(all, today)
    expect(g.upcoming.map((t) => t.id)).toEqual(['bientot', 'plustard'])
    expect(g.ideas.map((t) => t.id)).toEqual(['idee'])
    expect(g.past.map((t) => t.id)).toEqual(['ancien'])
    expect(g.shelved.map((t) => t.id).sort()).toEqual(['annule', 'archive'])
  })
  it('écarte idées, annulés et archivés du compte à rebours et de la frise', () => {
    const s = selectTrips(all, today)
    expect(s.nextTrip?.id).toBe('bientot')
    expect(s.lastTrip?.id).toBe('ancien')
    expect(s.friseTrips.map((t) => t.id)).toEqual(['ancien'])
    expect(s.sorted).toHaveLength(6)
    expect(isPast(idea, today)).toBe(false)
    expect(selectTrips([idea], today).nextTrip).toBeUndefined()
  })
  it('ne compte pas un pays inconnu dans les statistiques', () => {
    const stats = tripStats([old], () => [])
    expect(stats.countries).toEqual([])
    expect(stats.continents).toBe(0)
  })
})

describe('écritures d’un voyage', () => {
  it('donne le propriétaire Firestore d’un voyage', () => {
    const uidOf = (p: 'alex' | 'antoine') => `uid-${p}`
    expect(ownerUid('both', uidOf)).toBeNull()
    expect(ownerUid('alex', uidOf)).toBe('uid-alex')
  })
  it('duplique une préparation sans ses dates', () => {
    const prep = blankPrep('v', 'Oslo')
    const line = (p: typeof prep, step: string, k: string) => p.steps.find((s) => s.id === step)!.proposals[0].find((l) => l.k === k)!
    line(prep, 'dates', 'Aller').v = '25 mars'
    line(prep, 'logement', 'Quartier').v = 'Centre'
    const copy = duplicatePrep(prep, 'w', 'Oslo (copie)')
    expect([copy.id, copy.name]).toEqual(['w', 'Oslo (copie)'])
    expect(line(copy, 'dates', 'Aller').v).toBe('')
    expect(line(copy, 'logement', 'Quartier').v).toBe('Centre')
    expect(line(prep, 'dates', 'Aller').v).toBe('25 mars')
  })
})

describe('itinéraire d’un voyage', () => {
  it('reprend la préparation quand le voyage n’a pas d’itinéraire', () => {
    const prep = blankPrep('v', 'Oslo')
    prep.steps.find((s) => s.id === 'itin')!.proposals[0][1].v = 'Fjord'
    const trip = newTrip('v', 'Oslo', 'both')
    expect(itineraryOf(trip, prep)).toEqual([{ day: 'Jour 2', text: 'Fjord' }])
    expect(itineraryOf({ ...trip, itinerary: ['Arrivée'] }, prep)).toEqual([{ day: 'Jour 1', text: 'Arrivée' }])
    expect(itineraryOf(trip, undefined)).toEqual([])
  })
})

describe('voyage de « Sur place »', () => {
  it('prend le prochain voyage que l’on peut gérer', () => {
    const today = new Date(2026, 11, 28)
    const hers = newTrip('solo', 'Solo', 'alex', '2027-01-05', '2027-01-08')
    const ours = newTrip('nous', 'Nous', 'both', '2027-03-25', '2027-04-02')
    expect(onsiteTrip([ours, hers], today, 'antoine')?.id).toBe('nous')
    expect(onsiteTrip([ours, hers], today, 'alex')?.id).toBe('solo')
    expect(onsiteTrip([newTrip('idee', 'Idée', 'both')], today, 'alex')).toBeUndefined()
  })
})

describe('corrections de la relecture finale', () => {
  const today = new Date(2026, 11, 28)

  it('ne plante pas sur un document de voyage incomplet', () => {
    const broken = toTrip({ id: 'x', hid: 'foyer', ownerId: null, visibility: 'household', state: 'archive' } as never)
    expect([broken.name, broken.start, broken.itinerary, broken.pins]).toEqual(['', '', [], []])
    expect(() => selectTrips([broken, newTrip('a', 'A', 'both')], today)).not.toThrow()
  })
  it('montre le programme au-delà du troisième jour importé', () => {
    const step = blankPrep('v', 'Oslo').steps.find((s) => s.id === 'itin')!
    const done = importResponse(step, 'Jour 1 : Arrivée\nJour 2 : Musée\nJour 3 : Port\nJour 4 : Fjord\nJour 5 : Retour')
    const prep = { ...blankPrep('v', 'Oslo'), steps: [done] }
    expect(onsiteProgram(prep, 4)).toEqual(['Fjord'])
    expect(onsiteProgram(prep, 5)).toEqual(['Retour'])
  })
  it('nomme une ligne ajoutée à l’itinéraire « Jour n »', () => {
    expect(newLineLabel('itin', 3)).toBe('Jour 4')
    expect(newLineLabel('dest', 4)).toBe('Ligne 5')
  })
  it('copie un voyage en commun ou en perso au choix', () => {
    const copy = copyTrip(newTrip('a', 'Oslo', 'alex', '2027-01-01', '2027-01-03'), 'b', 'both')
    expect([copy.id, copy.name, copy.owner, copy.start]).toEqual(['b', 'Oslo (copie)', 'both', ''])
  })
})

describe('pages du carnet', () => {
  it('lit une page par son numéro, même quand des jours sont vides', () => {
    const pages = [{ index: 2, text: 'jour 3' }]
    expect(pageAt(pages, 0)).toBeUndefined()
    expect(pageAt(pages, 2)?.text).toBe('jour 3')
    expect(nextPageIndex(pages)).toBe(3)
    expect(nextPageIndex([])).toBe(0)
  })
})

describe('nom à chercher depuis un lien Maps', () => {
  it('prend le texte partagé avec le lien, ou le nom inscrit dans le lien', () => {
    expect(placeQuery('Tour Eiffel https://maps.app.goo.gl/abc')).toBe('Tour Eiffel')
    expect(placeQuery('Tour Eiffelhttps://maps.app.goo.gl/abc')).toBe('Tour Eiffel')
    expect(placeQuery('https://www.google.com/maps/search/Caf%C3%A9+de+Flore')).toBe('Café de Flore')
    expect(placeQuery('https://maps.google.com/?q=Duomo+di+Milano&ftid=1')).toBe('Duomo di Milano')
    expect(placeQuery('https://maps.app.goo.gl/abc')).toBeNull()
    expect(placeQuery('Louvre, Paris')).toBe('Louvre, Paris')
  })
})

describe('lien Maps partagé avec un texte', () => {
  it('lit les coordonnées du lien plutôt que de chercher le texte', () => {
    expect(parsePlace('Repère placé https://maps.google.com/?q=48.8584,2.2945')).toMatchObject({ lat: 48.8584, lon: 2.2945 })
  })
})
describe('nom d’un lieu partagé avec ses coordonnées', () => {
  it('garde le texte partagé plutôt que « Lieu »', () => {
    expect(parsePlace('Musée d’Orsay https://maps.google.com/?q=48.86,2.3266')?.label).toBe('Musée d’Orsay')
    expect(parsePlace('https://maps.google.com/?q=48.86,2.3266')?.label).toBe('Lieu')
  })
})
