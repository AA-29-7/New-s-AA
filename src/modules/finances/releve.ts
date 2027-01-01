/** Relevé déchiffré : contrôle et fusion avec les montants saisis. Les scripts Node importent ce fichier. */
import type { Comptes, Reglages } from './types'

export interface Releve {
  version: 1
  date: string
  livrets: number | null
  actions: number | null
  depenses: number | null
  groupes: Comptes['groupes']
}

export const CHAMPS_RELEVE = ['livrets', 'actions', 'depenses'] as const
export type ChampReleve = (typeof CHAMPS_RELEVE)[number]
export const JOURS_ANCIEN = 10

// Les messages ne citent jamais le contenu : ils peuvent finir dans un journal.
const refus = (ou: string) => new Error(`Relevé invalide : ${ou}.`)

const nombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const montant = (v: unknown, ou: string) => {
  if (v === null) return null
  if (!nombre(v) || v < 0) throw refus(ou)
  return v
}
const objet = (v: unknown, ou: string) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw refus(ou)
  return v as Record<string, unknown>
}
const liste = (v: unknown, ou: string) => {
  if (!Array.isArray(v)) throw refus(ou)
  return v.map((x) => objet(x, ou))
}
const texte = (v: unknown, ou: string) => {
  if (typeof v !== 'string') throw refus(ou)
  return v
}

export function lireReleve(json: string): Releve {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    throw refus('JSON illisible')
  }
  const r = objet(raw, 'un objet est attendu')
  if (r.version !== 1) throw refus('version')
  const date = texte(r.date, 'date')
  const jour = new Date(date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(jour.getTime()) || !jour.toISOString().startsWith(date)) throw refus('date')
  return {
    version: 1,
    date,
    livrets: montant(r.livrets, 'livrets'),
    actions: montant(r.actions, 'actions'),
    depenses: montant(r.depenses, 'depenses'),
    groupes: liste(r.groupes, 'groupes').map((g) => ({
      nom: texte(g.nom, 'nom de groupe'),
      lignes: liste(g.lignes, 'lignes').map((l) => {
        // Un solde de compte peut être négatif (découvert).
        if (!nombre(l.montant)) throw refus('montant de ligne')
        return { nom: texte(l.nom, 'nom de ligne'), detail: texte(l.detail, 'détail de ligne'), montant: l.montant }
      }),
    })),
  }
}

/** Une saisie à la main reste prioritaire ; une valeur `null` du relevé ne remplace rien. */
export function avecReleve(manuel: Reglages, releve: Releve | null) {
  const reglages: Reglages = { ...manuel }
  const duReleve: ChampReleve[] = []
  const remplaces: ChampReleve[] = []
  for (const champ of CHAMPS_RELEVE) {
    const auto = releve?.[champ]
    if (!nombre(auto)) continue
    if (nombre(manuel[champ])) remplaces.push(champ)
    else {
      reglages[champ] = auto
      duReleve.push(champ)
    }
  }
  return { reglages, duReleve, remplaces }
}

export const ancien = (date: string, aujourdhui: string) =>
  (Date.parse(aujourdhui) - Date.parse(date)) / 86_400_000 > JOURS_ANCIEN
