import type { Owner, Person } from '../../shared/person'
import type { StickerColor } from '../../shared/ui'

export type CatId = 'transport' | 'logement' | 'resto' | 'activites' | 'courses' | 'shopping' | 'local'

export interface Category {
  id: CatId
  emoji: string
  color: StickerColor
  name: string
}

/** Qui a payé : une personne, ou l'épargne commune (hors remboursements). */
export type Payer = Person | 'commun'

export interface Expense {
  id: string
  cat: CatId
  label: string
  amount: number
  who: Payer
  day: string
  /** Part d'Alex dans la dépense, de 0 à 1 (0,5 si absente). */
  share?: number
  /** Saisie dans la devise du voyage ; `amount` reste en euros. */
  orig?: { amount: number; currency: string } | null
  /** Détail de la ligne, repris du classeur. */
  note?: string
  /** Payeur d'après le classeur au dernier import : distingue son changement d'une correction faite ici. */
  fileWho?: Payer
  /** Ordre de saisie (millisecondes) ; les plus récentes sont en bas. */
  at: number
  /** Saisie hors connexion, pas encore envoyée (posé à la lecture). */
  pending?: boolean
}

export interface PlaceExtra {
  id?: string
  date?: string
  note?: string
}
export type Pin = [label: string, lon: number, lat: number, extra?: PlaceExtra]

export interface Trip {
  id: string
  name: string
  country: string
  continent: string
  /** Dates ISO (AAAA-MM-JJ) ; vides pour une idée. */
  start: string
  end: string
  owner: Owner
  /** Voyage mis de côté sans être supprimé. */
  state?: 'annule' | 'archive'
  emoji: string
  color: StickerColor
  rotate: number
  memory: string
  /** Souvenir préféré de chacun, révélé quand les deux ont répondu. */
  memories?: Partial<Record<Person, string>>
  /** Commentaire repris du classeur. */
  comment?: string
  /** Total des dépenses de démonstration quand le détail n'est pas saisi. */
  total: number
  ideal?: number
  limit?: number
  /** Nombre de photos de démonstration (vignettes rayées). */
  photos: number
  /** Comptes réglés (« Marquer comme réglé »). */
  settled?: boolean
  /** Écart déjà remboursé : seul le nouveau solde reste dû. */
  settledDiff?: number
  /** Devise sur place et taux (unités pour 1 €). */
  currency?: string | null
  /** Vrai dès qu'un budget a été choisi (sinon, pas d'alerte). */
  budgetSet?: boolean
  /** Photo de couverture choisie. */
  cover?: string | null
  /** Dossier Drive pour les photos en plus des 20. */
  drive?: string | null
  rate?: number | null
  /** Repères de la carte, une étape chacun : [libellé, longitude, latitude, détail facultatif]. */
  pins: Pin[]
  itinerary: string[]
}

export interface Photo {
  id: string
  /** Vignette de démonstration (rayures) quand il n'y a pas de vraie photo. */
  color?: StickerColor
  /** Photo redimensionnée (data URL JPEG, < 1 Mo) stockée dans le document. */
  data?: string
  caption?: string
  /** Étape à laquelle la photo est rattachée (facultatif). */
  place?: string | null
}

export interface NotebookPage {
  /** Numéro de la page (le jour, moins un, dans un carnet par jour). Les pages non écrites laissent des trous. */
  index?: number
  /** Jour du voyage d'une note prise sur place dans un carnet libre. */
  day?: number
  title: string
  text: string
  author?: Person
  photos: string[]
}

export interface Notebook {
  mode: 'free' | 'daily' | null
  pages: NotebookPage[]
}

export type StepId = 'dest' | 'dates' | 'budget' | 'vols' | 'logement' | 'pack' | 'acts' | 'itin' | 'docs'
export type StepStatus = 'todo' | 'wip' | 'ia' | 'ok'

export interface StepLine {
  k: string
  v: string
  /** Autres propositions de l'IA, utilisées à la régénération. */
  alts: string[]
  locked: boolean
}

export interface Step {
  id: StepId
  emoji: string
  color: StickerColor
  rotate: number
  title: string
  kind: 'lines' | 'budget' | 'pack' | 'acts'
  mode: 'auto' | 'manual'
  status: StepStatus
  /** Nombre de propositions demandées (1 à 3). */
  count: number
  selected: number
  /** Vrai dès que l'étape a un contenu. */
  filled: boolean
  /** Bouton « Réserver sur le site officiel ». */
  bookable?: boolean
  proposals: StepLine[][]
  budget?: Record<CatId, number>
}

export interface PackItem {
  label: string
  done: boolean
  tag: string
}

export type ActivityStatus = 0 | 1 | 2

export interface Activity {
  name: string
  price: string
  duration: string
  rating: string
  place: string
  status: ActivityStatus
  /** Jour du voyage, 0 = pas placé. */
  day: number
  color: StickerColor
}

export interface PrepTrip {
  id: string
  name: string
  ideal: number
  limit: number
  steps: Step[]
  pack: Record<Payer, PackItem[]>
  packParams: string[]
  activities: Activity[]
  /** Pour que les propositions de Claude soient à votre goût. */
  about?: About
}

export interface About {
  reason: string
  pace: string
  tastes: string
  avoid: string
}

export interface Offer {
  id: number
  type: 'Séjour' | 'Train' | 'Vol' | 'Hôtel' | 'Activité' | 'Idée'
  emoji: string
  color: StickerColor
  destination: string
  dates: string
  /** Prix pour deux, en euros ; null pour une idée sans prix. */
  price: number | null
  per: string
  reading: string
  trip: string
  weather: string
  why: string
  /** Page où l'offre a été lue. */
  link?: string
  shortcuts: string[]
  /** Champs structurés pour les filtres. */
  zones: string[]
  transport: 'Avion' | 'Train' | 'Voiture'
  hours: number
  temp: number
  nights: number
  themes: string[]
  /** Périodes du filtre « Quand » couvertes par l'offre. */
  when: string[]
  /** Visa nécessaire depuis la France. */
  visa: boolean
  /** [longitude, latitude] ; absent si hors de la carte d'Europe. */
  coord?: [number, number]
}

export type HomeSectionId = 'prep' | 'frise' | 'saved' | 'souv' | 'solde' | 'budget'

/** Préférences de la personne connectée dans le Carnet (document privé `userPrefs`). */
export interface Prefs {
  saved: number[]
  dismissed: number[]
  homeOrder: HomeSectionId[]
  homeOn: Partial<Record<HomeSectionId, boolean>>
  origin: string
  /** Dernier téléchargement des données, 0 = jamais. */
  exportedAt: number
  /** Listes de valise gardées pour les prochains voyages. */
  packTemplates: { label: string; items: string[] }[]
  lastCat: CatId
  filters: Record<string, string[]>
}
