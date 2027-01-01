import type { BaseDoc } from '../../lib/data/types'
import type { CleEnregistree, Enveloppe } from './crypto'

export type Choix = 'louer' | 'vivre'
export type Montant = 'revenu' | 'part' | 'livrets' | 'actions' | 'depenses' | 'loyer' | 'prix' | 'apport' | 'loyerPercu'

/** Document `<uid>_reglages` : un champ par montant, absent ou null tant qu'il n'est pas saisi. */
export type Reglages = Partial<Record<Montant, number | null>> & { choix?: Choix }

export interface Lien { texte: string; url: string }
export interface Etape { id: string; echeance: string; titre: string; details: string[]; liens: Lien[] }
export interface Part { nom: string; ou: string; part: number; type: 'livret' | 'actions' }
export interface Repartition { matelasIncomplet: Part[]; matelasPlein: Part[] }
export interface Comptes { date: string; groupes: { nom: string; lignes: { nom: string; detail: string; montant: number }[] }[] }
export interface Repere { question: string; reponse: string }
export interface Explication extends Repere { liens: Lien[] }

/** Document `<uid>_plan` : contenu importé. */
export interface Plan {
  version: 1
  etapes: Etape[]
  repartition: Repartition
  comptes: Comptes
  reperes: Repere[]
  explications: Explication[]
}

/** Document `<uid>_suivi`. */
export interface Suivi { faites?: string[]; mois?: string[] }

/** Documents `<uid>_cle` et `<uid>_releve`. */
export interface Auto { cle?: CleEnregistree; enveloppe?: Enveloppe }

export type FinanceDoc = BaseDoc & Reglages & Partial<Plan> & Suivi & Auto
