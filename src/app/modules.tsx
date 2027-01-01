import type { ComponentType } from 'react'
import { CARNET_NAV, CarnetModule, useCarnetSummary } from '../modules/carnet'
import { FINANCES_NAV, FinancesModule } from '../modules/finances'
import { HABITS_NAV, HabitsModule, HabitsTodayCard, habitsSeeder, useHabitsSummary } from '../modules/habitudes'
import { JOURNAL_NAV, JournalModule, useJournalSummary } from '../modules/journal'
import { MENU_NAV, MenuModule, useMenuSummary } from '../modules/menu'
import { useVisionSummary, VisionModule } from '../modules/vision'
import type { PersonId } from '../lib/data'
import type { DemoSeeder } from '../shared/seed/DemoSeed'
import { ComingSoon, type StickerColor } from '../shared/ui'

/** Entrée de navigation interne à un module (barre basse mobile, barre latérale bureau). */
export interface ModuleNavItem {
  /** Chemin relatif au module ('' = accueil du module). */
  to: string
  label: string
  emoji: string
  color: StickerColor
  rotate?: number
  /** Bouton central rond qui dépasse de la barre basse. */
  central?: boolean
}

export interface ModuleSummary {
  title: string
  note?: string
}

/**
 * Un module = une gommette (fond + émoji) + un nom + une carte sur l'accueil.
 * Le registre est le seul point de contact entre la coque et les modules :
 * l'accueil n'importe jamais le code d'un module directement.
 */
export interface AppModule {
  id: string
  label: string
  /** Libellé court pour la barre basse mobile. */
  navLabel?: string
  emoji: string
  color: StickerColor
  rotate: number
  /** Page du module ; remplacer l'écran « bientôt » lorsque le module est livré. */
  component: ComponentType
  /** Module privé : signalé par un cadenas (Journal, Vision). */
  private?: boolean
  /** Module réservé à une personne : invisible et inaccessible pour l'autre. */
  only?: PersonId
  /** Texte de la carte du module sur l'accueil. */
  summary: ModuleSummary
  /** Variante dynamique de `summary`, fournie par le module (hook React). */
  useSummary?: () => ModuleSummary
  /** Navigation interne du module. */
  subnav?: ModuleNavItem[]
  /** Carte du jour affichée sur l'accueil (remplace la carte du module). */
  TodayCard?: ComponentType
  /** Semis de démonstration (actif seulement avec VITE_SEED_DEMO=true). */
  seeder?: DemoSeeder
}

const soon = (emoji: string, color: StickerColor, title: string) => () => (
  <ComingSoon emoji={emoji} color={color} title={title} />
)

export const modules: AppModule[] = [
  {
    id: 'habitudes',
    label: 'Habitudes',
    emoji: '💪',
    color: 'sage',
    rotate: -6,
    component: HabitsModule,
    summary: { title: 'Habitudes' },
    useSummary: useHabitsSummary,
    TodayCard: HabitsTodayCard,
    seeder: habitsSeeder,
    subnav: [...HABITS_NAV],
  },
  {
    id: 'carnet',
    label: 'Carnet de voyage',
    navLabel: 'Voyages',
    emoji: '🌍',
    color: 'honey',
    rotate: 4,
    component: CarnetModule,
    summary: { title: 'Carnet de voyage' },
    useSummary: useCarnetSummary,
    subnav: [...CARNET_NAV],
  },
  {
    id: 'journal',
    label: 'Journal',
    emoji: '🌙',
    color: 'lavender',
    rotate: -3,
    private: true,
    component: JournalModule,
    summary: { title: 'Ton Journal' },
    useSummary: useJournalSummary,
    subnav: [...JOURNAL_NAV],
  },
  {
    id: 'menu',
    label: 'Menu',
    emoji: '🍽️',
    color: 'mint',
    rotate: -4,
    component: MenuModule,
    summary: { title: 'Au menu' },
    useSummary: useMenuSummary,
    subnav: [...MENU_NAV],
  },
  {
    id: 'vision',
    label: 'Vision',
    emoji: '🌟',
    color: 'rose',
    rotate: 5,
    private: true,
    only: 'alex',
    component: VisionModule,
    summary: { title: 'Ma vision' },
    useSummary: useVisionSummary,
  },
  {
    id: 'finances',
    label: 'Mes finances',
    navLabel: 'Finances',
    emoji: '💶',
    color: 'sage',
    rotate: 3,
    private: true,
    only: 'antoine',
    component: FinancesModule,
    // Texte neutre et fixe : l'accueil ne lit rien et n'affiche jamais de montant.
    summary: { title: 'Mon plan' },
    subnav: [...FINANCES_NAV],
  },
  {
    id: 'bobine',
    label: 'Bobine',
    emoji: '🎬',
    color: 'coral',
    rotate: 6,
    component: soon('🎬', 'coral', 'Bobine'),
    summary: { title: 'Lancer la roue', note: 'Bientôt' },
  },
]

/** Les modules visibles par une personne : seule liste à donner aux routes, à la coque et à l'accueil. */
export const modulesFor = (person: PersonId) => modules.filter((m) => !m.only || m.only === person)

/** Modules épinglés dans la barre basse mobile (les autres sont sous « Tout »). */
export const PINNED_MODULES = ['habitudes', 'carnet', 'journal']
