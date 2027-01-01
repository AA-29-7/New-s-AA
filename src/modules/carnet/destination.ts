/** Émoji lié à la destination d'un voyage. Pur, calculé à l'affichage : rien n'est réécrit en base. */
import { slug } from './sheet'
import type { Trip } from './types'

/** Villes et lieux qui ont un symbole. */
const CITIES: Record<string, string> = {
  paris: '🗼', nice: '🌴', marseille: '⛵', bordeaux: '🍷', lyon: '🦁', annecy: '🏞️', biarritz: '🏄',
  'la-rochelle': '⛵', 'puy-du-fou': '🏰', 'saint-malo': '🌊', strasbourg: '🥨', crozon: '🌊', chamonix: '🏔️',
  rome: '🏛️', venise: '🛶', florence: '🎨', naples: '🍕', milan: '👗', come: '🏞️',
  barcelone: '🦎', madrid: '🎨', seville: '💃', valence: '🍊', alicante: '🏖️', malaga: '🏖️', majorque: '🏝️',
  lisbonne: '🚋', porto: '🍷', madere: '🌺', faro: '🏖️',
  londres: '🎡', edimbourg: '🏰', athenes: '🏛️', santorin: '🌅', crete: '🏝️', corfou: '🏝️',
  amsterdam: '🚲', bruxelles: '🧇', bruges: '🦢', berlin: '🐻', munich: '🥨', vienne: '🎻', salzbourg: '🎼',
  prague: '🏰', budapest: '♨️', copenhague: '🧜', marrakech: '🕌', essaouira: '🌬️',
  'new-york': '🗽', tokyo: '🏮', kyoto: '⛩️', dubai: '🏙️', istanbul: '🕌', 'le-caire': '🐫',
}

/** Code ISO de chaque pays, d'où se déduit son drapeau. */
const COUNTRIES: Record<string, string> = {
  france: 'FR', italie: 'IT', espagne: 'ES', portugal: 'PT', 'royaume-uni': 'GB', angleterre: 'GB', ecosse: 'GB',
  irlande: 'IE', belgique: 'BE', 'pays-bas': 'NL', allemagne: 'DE', autriche: 'AT', suisse: 'CH', danemark: 'DK',
  suede: 'SE', norvege: 'NO', finlande: 'FI', islande: 'IS', grece: 'GR', croatie: 'HR', slovenie: 'SI',
  pologne: 'PL', tchequie: 'CZ', hongrie: 'HU', malte: 'MT', chypre: 'CY', roumanie: 'RO', bulgarie: 'BG',
  albanie: 'AL', montenegro: 'ME', estonie: 'EE', lettonie: 'LV', lituanie: 'LT',
  'etats-unis': 'US', usa: 'US', canada: 'CA', mexique: 'MX', bresil: 'BR', argentine: 'AR', chili: 'CL',
  perou: 'PE', colombie: 'CO', cuba: 'CU', 'costa-rica': 'CR', guadeloupe: 'GP', martinique: 'MQ',
  japon: 'JP', chine: 'CN', thailande: 'TH', vietnam: 'VN', indonesie: 'ID', inde: 'IN', 'coree-du-sud': 'KR',
  jordanie: 'JO', 'emirats-arabes-unis': 'AE', turquie: 'TR', cambodge: 'KH', 'sri-lanka': 'LK', maldives: 'MV',
  maroc: 'MA', tunisie: 'TN', egypte: 'EG', senegal: 'SN', 'afrique-du-sud': 'ZA', kenya: 'KE', tanzanie: 'TZ',
  'cap-vert': 'CV', maurice: 'MU', reunion: 'RE', madagascar: 'MG',
  australie: 'AU', 'nouvelle-zelande': 'NZ', 'polynesie-francaise': 'PF',
}

const flag = (code: string) => String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))

/** Cherche une entrée en mots entiers dans un texte (« rome » ne se lit pas dans « Romorantin »). */
const find = (table: Record<string, string>, text: string) => {
  const words = `-${slug(text)}-`
  const key = Object.keys(table).find((k) => words.includes(`-${k}-`))
  return key ? table[key] : undefined
}

export function destinationEmoji(trip: Pick<Trip, 'name' | 'country' | 'emoji'>): string {
  const city = find(CITIES, trip.name)
  if (city) return city
  const code = find(COUNTRIES, trip.country) ?? find(COUNTRIES, trip.name)
  return code ? flag(code) : trip.emoji
}
