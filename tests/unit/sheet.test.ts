import { deflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { expenseDocId, matchTrips, payerUpdate, guessYears, parseWorkbook, planExpenses, type Cell, type SheetTrip } from '../../src/modules/carnet/sheet'
import { readXlsx } from '../../src/modules/carnet/sheetFile'
import { ROME_EXPENSES, TRIPS, lisbonPrep } from '../../src/modules/carnet/data/demo'
import { demoTrips, hasOwnContent } from '../../src/modules/carnet/demoCleanup'

/** Données inventées : les vrais voyages ne vont pas dans le dépôt (public). */
const c = (x: number, y: number, text: string): Cell => ({ x, y, text })
const recap: Cell[] = [
  c(50, 80, 'DÉBUT'), c(500, 80, 'COMMENTAIRE'),
  c(50, 97, 'NICE'), c(110, 97, '3 au 5 mai'), c(300, 97, '10.00€'), c(500, 97, 'Trop chaud'),
]
/** Mise en page du PDF : catégorie et montant centrés sur leur bloc d'explications. */
const nice: Cell[] = [
  c(160, 64, 'BUDGET NICE'), c(150, 75, 'DU 3 AU 5 MAI'), c(400, 69, 'BUDGET UTILISÉ'), c(525, 69, '175.00€'),
  c(160, 100, 'Total €'), c(220, 100, 'Total £'), c(260, 100, 'Explication dépenses'),
  c(260, 120, '- Bus'), c(260, 131, '- Uber retour'), c(260, 142, '- Tram'),
  c(60, 131, 'Déplacement'), c(150, 131, '30.00€'), c(220, 131, '£26.00'),
  c(260, 160, '- Pizza'), c(260, 171, '- Glace'), c(60, 165.5, 'Resto'), c(150, 165.5, '40.00€'),
  c(60, 190, 'Visite musée'), c(150, 190, '0.00€'),
  c(60, 205, 'SOUS TOTAL'), c(150, 205, '70.00€'), c(260, 205, 'Hors hébergement'),
  c(60, 220, 'Hébergement'), c(150, 220, '105.00€'),
  c(60, 235, 'TOTAL'), c(150, 235, '175.00€'),
  c(60, 260, 'Antoine a avancé'), c(100, 275, '25 Resto samedi'), c(100, 290, '5'), c(130, 290, 'Uber'), c(100, 305, '30'),
]
const template: Cell[] = [
  c(160, 64, 'BUDGET VILLE'), c(150, 75, 'DU XX AU XX MOIS'),
  c(160, 100, 'Total'), c(260, 100, 'Explication dépenses'), c(60, 130, 'TOTAL'), c(150, 130, '0.00€'),
]

describe('lecture du classeur de voyages', () => {
  const { trips, warnings } = parseWorkbook([recap, nice, template], true)
  const t = trips[0]

  it('ignore le modèle vide et lit le voyage, ses dates et son commentaire', () => {
    expect(trips).toHaveLength(1)
    expect(t).toMatchObject({ name: 'Nice', country: 'France', from: { day: 3, month: 5 }, to: { day: 5, month: 5 }, comment: 'Trop chaud', total: 175, sum: 175 })
    expect(warnings).toEqual([])
  })
  it('rattache chaque bloc d’explications à sa ligne et isole les avances', () => {
    expect(t.lines.map((l) => [l.name, l.amount, l.who, l.cat, l.note])).toEqual([
      ['Déplacement', 25, 'commun', 'local', 'Bus, Uber retour, Tram'],
      ['Déplacement', 5, 'antoine', 'local', 'Avancé : Uber'],
      ['Resto', 15, 'commun', 'resto', 'Pizza, Glace'],
      ['Resto', 25, 'antoine', 'resto', 'Avancé : Resto samedi'],
      ['Hébergement', 105, 'commun', 'logement', ''],
    ])
    expect(t.lines[0].orig).toBeUndefined() // ligne partagée : le montant en livres ne se découpe pas
  })
  it('ne coupe pas un nom qui contient « du »', () => {
    const park = nice.map((x) => (x.text === 'BUDGET NICE' ? { ...x, text: 'BUDGET PUY DU FOU' } : x))
    expect(parseWorkbook([park], true).trips[0]).toMatchObject({ name: 'Puy du Fou', country: 'France' })
  })
  it('signale un total qui ne tombe pas juste', () => {
    const bad = nice.map((x) => (x.y === 220 && x.x === 150 ? { ...x, text: '100.00€' } : x))
    expect(parseWorkbook([recap, bad], true).trips[0]).toMatchObject({ sum: 170, total: 175 })
  })
  it('lit un tableur : montants numériques et explications dans la même cellule ou en dessous', () => {
    const sheet: Cell[] = [
      c(0, 0, 'BUDGET NICE\nDU 3 AU 5 MAI 2027'), c(1, 2, 'Total'), c(2, 2, 'Explication dépenses'),
      { x: 0, y: 3, text: 'Resto' }, { x: 1, y: 3, text: '40', num: 40 }, c(2, 3, '- Pizza\n- Glace'),
      c(0, 4, 'Kdo'), { x: 1, y: 4, text: '8.5', num: 8.5 }, c(2, 4, '- Savon'), c(2, 5, '- Carte'),
      c(0, 6, 'TOTAL'), { x: 1, y: 6, text: '48.5', num: 48.5 },
    ]
    const [trip] = parseWorkbook([sheet], false).trips
    expect(trip.year).toBe(2027)
    expect(trip.lines.map((l) => [l.amount, l.note])).toEqual([[40, 'Pizza, Glace'], [8.5, 'Savon, Carte']])
  })
})

const trip = (name: string, month: number, day: number): SheetTrip => ({ name, country: '', from: { day, month }, to: { day: day + 2, month }, comment: '', lines: [], issues: [], total: 0, sum: 0 })

describe('années et mises à jour', () => {
  it('déduit les années d’une liste dans l’ordre chronologique', () => {
    const years = guessYears([trip('A', 3, 15), trip('B', 7, 11), trip('C', 9, 6), trip('D', 2, 13), trip('E', 3, 12)], new Date(2026, 11, 29))
    expect(years).toEqual([2025, 2025, 2025, 2026, 2026])
  })
  it('retrouve un voyage déjà importé ou saisi à la main, pas un voyage perso', () => {
    const t = trip('Nice', 5, 3)
    const base = { name: 'nice', start: '2024-05-04', owner: 'both' as const }
    const find = (e: { id: string; name: string; start: string; owner: 'both' | 'alex' }, year = 2024) => matchTrips([t], [year], [e])[0]?.id
    expect(find({ id: 'v1', ...base })).toBe('v1')
    expect(find({ id: 'xl-nice-2024-0503', ...base, name: 'Renommé' })).toBe('xl-nice-2024-0503')
    expect(find({ id: 'v1', ...base, start: '2023-05-03' })).toBe('v1') // année corrigée
    expect(find({ id: 'v1', ...base, owner: 'alex' })).toBeUndefined()
    expect(find({ id: 'v1', ...base, start: '2024-09-04' })).toBeUndefined()
    expect(find({ id: 'v1', ...base }, 2026)).toBeUndefined()
  })
  it('ne fond pas deux séjours au même endroit, d’une année sur l’autre', () => {
    const old = { id: 'xl-nice-2025-0503', name: 'Nice', start: '2025-05-03', owner: 'both' as const }
    expect(matchTrips([trip('Nice', 5, 3), trip('Nice', 5, 3)], [2025, 2026], [old]).map((e) => e?.id)).toEqual([old.id, undefined])
    expect(matchTrips([trip('Nice', 5, 3), trip('Nice', 5, 12)], [2025, 2026], [old]).map((e) => e?.id)).toEqual([old.id, undefined])
  })
  it('met à jour sans doublon, garde ce qui a été saisi à la main', () => {
    const line = { key: 'resto', name: 'Resto', cat: 'resto' as const, who: 'commun' as const, amount: 40, note: 'Pizza' }
    const id = expenseDocId('v1', 'resto')
    const plan = planExpenses('v1', [line], [{ id, amount: 30, label: 'Resto' }, { id: expenseDocId('v1', 'kdo'), amount: 8, label: 'Kdo' }, { id: 'e123', amount: 5, label: 'Café' }])
    expect(plan.update.map((u) => u.id)).toEqual([id])
    expect(plan.create).toEqual([])
    expect(plan.remove).toEqual([expenseDocId('v1', 'kdo')])
    expect(planExpenses('v1', [line], []).create.map((x) => x.id)).toEqual([id])
  })
})

/** Petit .xlsx fabriqué à la main : un zip avec les entrées utiles. */
function zip(files: Record<string, string>): Uint8Array {
  const local: Buffer[] = []
  const central: Buffer[] = []
  let at = 0
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text))
    const head = Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(name.length, 26)
    const dir = Buffer.alloc(46)
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(8, 10); dir.writeUInt32LE(data.length, 20); dir.writeUInt16LE(name.length, 28); dir.writeUInt32LE(at, 42)
    local.push(head, Buffer.from(name), data)
    central.push(dir, Buffer.from(name))
    at += 30 + name.length + data.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(at, 16)
  return new Uint8Array(Buffer.concat([...local, ...central, end]))
}

describe('fichier .xlsx', () => {
  it('lit les feuilles dans l’ordre, textes partagés et nombres', async () => {
    const sheets = await readXlsx(
      zip({
        'xl/workbook.xml': '<workbook><sheets><sheet name="A" sheetId="1" r:id="rId2"/><sheet name="B" sheetId="2" r:id="rId1"/></sheets></workbook>',
        'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
        'xl/sharedStrings.xml': '<sst><si><t>Café &amp; bar</t></si><si><r><t>en </t></r><r><t>deux</t></r></si></sst>',
        'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>seconde</t></is></c></row></sheetData></worksheet>',
        'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="2"><c r="A2" t="s"><v>0</v></c><c r="B2" s="3"/><c r="C2"><f>1+1</f><v>2.5</v></c><c r="AA2" t="s"><v>1</v></c></row></sheetData></worksheet>',
      }),
    )
    expect(sheets).toEqual([
      [{ x: 0, y: 1, text: 'Café & bar' }, { x: 2, y: 1, text: '2.5', num: 2.5 }, { x: 26, y: 1, text: 'en deux' }],
      [{ x: 0, y: 0, text: 'seconde' }],
    ])
  })
})

describe('nettoyage de la démonstration', () => {
  it('ne vise que les voyages restés d’origine', () => {
    const list = [
      { id: 'rome', name: 'Rome', start: '2026-04-09' },
      { id: 'londres', name: 'Londres', start: '2026-02-13' },
      { id: 'xl-rome-0409', name: 'Rome', start: '2026-04-09' },
    ]
    expect(demoTrips(list).map((t) => t.id)).toEqual(['rome'])
  })
  it('repère ce qui a été ajouté ou changé', () => {
    const seed = (id: string) => TRIPS.find((t) => t.id === id)!
    const [first] = ROME_EXPENSES
    expect(hasOwnContent(seed('cph'), [], [], [{}])).toBe(false)
    expect(hasOwnContent(seed('rome'), [first], [], [])).toBe(false)
    expect(hasOwnContent(seed('rome'), [{ ...first, amount: 1 }], [], [])).toBe(true)
    expect(hasOwnContent(seed('cph'), [{ ...first, id: 'e1' }], [], [])).toBe(true)
    expect(hasOwnContent(seed('cph'), [], [{ index: 0, text: 'Un vrai souvenir' }], [])).toBe(true)
    expect(hasOwnContent(seed('cph'), [], [], [{ data: 'data:image/jpeg;base64,x' }])).toBe(true)
    expect(hasOwnContent({ ...seed('cph'), memory: 'Autre' }, [], [], [])).toBe(true)
    expect(hasOwnContent({ ...seed('cph'), memories: { alex: 'Le port' } }, [], [], [])).toBe(true)
    expect(hasOwnContent(seed('lisbonne'), [], [], [], lisbonPrep())).toBe(false)
    const prep = lisbonPrep()
    prep.steps.find((x) => x.id === 'docs')!.proposals[0][2].v = 'Vraie réservation'
    expect(hasOwnContent(seed('lisbonne'), [], [], [], prep)).toBe(true)
  })
})

describe('cas trouvés à la relecture', () => {
  const sheet = (advance: string): Cell[] => nice.map((x) => (x.text === '25 Resto samedi' ? { ...x, text: advance } : x))
  it('signale une avance non rattachée et une feuille illisible', () => {
    expect(parseWorkbook([sheet('25 Billets du métro')], true).warnings).toEqual(['Nice : avance non rattachée « 25 Billets du métro », laissée au compte commun'])
    expect(parseWorkbook([sheet('Resto samedi 25')], true).warnings).toEqual(['Nice : avance illisible « Resto samedi 25 »'])
    const cut = nice.filter((x) => x.text !== 'TOTAL')
    expect(parseWorkbook([cut], true).warnings).toEqual(['Feuille non lue : BUDGET NICE DU 3 AU 5 MAI'])
  })
  it('garde le montant en livres d’un tableur', () => {
    const rows: Cell[] = [
      c(0, 0, 'BUDGET NICE\nDU 3 AU 5 MAI'), c(1, 1, 'Total €'), c(2, 1, 'Total £'), c(3, 1, 'Explication dépenses'),
      c(0, 2, 'Resto'), { x: 1, y: 2, text: '40', num: 40 }, { x: 2, y: 2, text: '34', num: 34 }, c(3, 2, 'Pizza'),
      c(0, 3, 'TOTAL'), { x: 1, y: 3, text: '40', num: 40 },
    ]
    expect(parseWorkbook([rows], false).trips[0].lines[0]).toMatchObject({ amount: 40, orig: { amount: 34, currency: 'GBP' } })
  })
  it('ne verse pas un ancien séjour dans un voyage à venir ou trop éloigné', () => {
    const t = [trip('Nice', 5, 3)]
    const at = (start: string) => ({ id: 'v1', name: 'Nice', start, owner: 'both' as const })
    expect(matchTrips(t, [2025], [at('2027-05-03')], new Date(2026, 11, 29))[0]).toBeUndefined()
    expect(matchTrips(t, [2025], [at('2023-05-03')], new Date(2026, 11, 29))[0]).toBeUndefined()
  })
  it('fait suivre les corrections quand une ligne identique est insérée', () => {
    const line = (key: string, amount: number, note: string) => ({ key, name: 'Resto', cat: 'resto' as const, who: 'commun' as const, amount, note })
    const stored = { id: expenseDocId('v1', 'resto'), amount: 40, label: 'Resto', note: 'Pizza' }
    const plan = planExpenses('v1', [line('resto', 12, 'Glace'), line('resto-2', 40, 'Pizza')], [stored])
    expect(plan.update.map((u) => [u.id, u.line.note])).toEqual([[stored.id, 'Pizza']])
    expect(plan.create.map((x) => x.id)).toEqual([expenseDocId('v1', 'resto') + '-2'])
    expect(plan.remove).toEqual([])
  })
})

describe('payeur à la mise à jour', () => {
  it('suit le classeur quand il change, garde sinon la correction faite dans l’appli', () => {
    expect(payerUpdate({ id: 'v1-xl-train', fileWho: 'commun' }, { who: 'commun' })).toEqual({ fileWho: 'commun' })
    expect(payerUpdate({ id: 'v1-xl-train', fileWho: 'commun' }, { who: 'antoine' })).toEqual({ who: 'antoine', fileWho: 'antoine' })
    expect(payerUpdate({ id: 'v1-xl-resto-antoine', note: 'Avancé : resto' }, { who: 'antoine' })).toEqual({ fileWho: 'antoine' })
    expect(payerUpdate({ id: 'v1-xl-resto-antoine', note: 'Avancé : resto' }, { who: 'commun' })).toEqual({ who: 'commun', fileWho: 'commun' })
    expect(payerUpdate({ id: 'v1-xl-train' }, { who: 'commun' })).toEqual({ fileWho: 'commun' })
    expect(payerUpdate({ id: 'v1-xl-cadeau-antoine' }, { who: 'commun' })).toEqual({ fileWho: 'commun' })
  })
})
