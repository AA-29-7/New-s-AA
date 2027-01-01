/** Calculs et contrôle de l'import de « Mes finances » (fonctions pures). Aucune donnée personnelle ici. */
import type {
  Choix, Explication, Lien, Part, Plan, Reglages, Repartition, Repere,
} from './types'

// Hypothèses au 1er janvier 2027 : à revoir quand les taux bougent.
export const MATELAS_MOIS = 6
export const TAUX_ACTIONS = [0.03, 0.05, 0.07] as const
export const TAUX_LIVRETS = 0.02
export const HORIZON_MOIS = 300
export const TAUX_REVENU_PASSIF = 0.04
export const FRAIS_ACHAT = 0.08
export const TAUX_PRET = 0.0407
export const ASSURANCE_PRET = 0.003
export const DUREE_PRET_MOIS = 300
export const ENDETTEMENT_MAX = 0.35
/** Part du loyer perçu retenue par la banque. */
export const LOYER_RETENU = 0.7
/** Part du loyer perçu qui reste après charges. */
export const LOYER_NET = 0.75

export const sommeMensuelle = (revenu: number, partPct: number) => (revenu * partPct) / 100
export const objectifMatelas = (depenses: number) => MATELAS_MOIS * depenses
export const revenuPassif = (patrimoine: number) => patrimoine * TAUX_REVENU_PASSIF

export const repartitionActive = (rep: Repartition, livrets: number, depenses: number) =>
  livrets >= objectifMatelas(depenses) ? rep.matelasPlein : rep.matelasIncomplet

export const repartir = (somme: number, parts: Part[]) => parts.map((p) => ({ ...p, montant: somme * p.part }))

export interface Depart {
  somme: number
  livrets: number
  actions: number
  depenses: number
  repartition: Repartition
}

/** Patrimoine mois par mois, de 0 (aujourd'hui) à `HORIZON_MOIS`. */
export function projection(d: Depart, tauxActions: number): number[] {
  const parMois = (annuel: number) => (1 + annuel) ** (1 / 12) - 1
  const ta = parMois(tauxActions)
  const tl = parMois(TAUX_LIVRETS)
  let livrets = d.livrets
  let actions = d.actions
  const out = [livrets + actions]
  for (let m = 0; m < HORIZON_MOIS; m++) {
    const parts = repartitionActive(d.repartition, livrets, d.depenses)
    const enActions = d.somme * parts.filter((p) => p.type === 'actions').reduce((s, p) => s + p.part, 0)
    livrets = livrets * (1 + tl) + (d.somme - enActions)
    actions = actions * (1 + ta) + enActions
    out.push(livrets + actions)
  }
  return out
}

/** Mensualité (assurance comprise) pour 1 € emprunté. */
function coutParEuro() {
  const t = TAUX_PRET / 12
  return t / (1 - (1 + t) ** -DUREE_PRET_MOIS) + ASSURANCE_PRET / 12
}

export const mensualite = (prix: number, apport: number) => Math.max(0, prix * (1 + FRAIS_ACHAT) - apport) * coutParEuro()

interface Charges {
  revenu: number
  loyer: number
  loyerPercu: number
  mensualite: number
}

export const endettement = (choix: Choix, c: Charges) =>
  choix === 'louer' ? (c.loyer + c.mensualite) / (c.revenu + LOYER_RETENU * c.loyerPercu) : c.mensualite / c.revenu

export const effortMensuel = (choix: Choix, c: Charges) =>
  choix === 'louer' ? Math.max(0, c.mensualite - LOYER_NET * c.loyerPercu) : c.mensualite - c.loyer

export function prixMaximum(choix: Choix, c: Omit<Charges, 'mensualite'> & { apport: number }) {
  const max = choix === 'louer'
    ? ENDETTEMENT_MAX * (c.revenu + LOYER_RETENU * c.loyerPercu) - c.loyer
    : ENDETTEMENT_MAX * c.revenu
  // Déjà au-delà de la limite sans crédit : aucun prix ne convient.
  return max < 0 ? 0 : (max / coutParEuro() + c.apport) / (1 + FRAIS_ACHAT)
}

/** Seule l'épargne au-delà du matelas compte pour l'apport. */
export const apportRestant = (apport: number, livrets: number, objectif: number) =>
  Math.max(0, apport - Math.max(0, livrets - objectif))

export const saisi = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v)

/** Résultats immobiliers ; `null` dès qu'un montant nécessaire n'est pas saisi. */
export function immobilier(choix: Choix, r: Reglages) {
  const louer = choix === 'louer'
  const { revenu, loyer, prix, apport, livrets, depenses } = r
  // « Y vivre » n'utilise pas le loyer perçu.
  const percu = louer ? r.loyerPercu : 0
  const m = saisi(prix) && saisi(apport) ? mensualite(prix, apport) : null
  const revenuOk = saisi(revenu) && revenu > 0

  return {
    mensualite: m,
    endettement:
      m !== null && revenuOk && saisi(percu) && (!louer || saisi(loyer))
        ? endettement(choix, { revenu, loyer: loyer ?? 0, loyerPercu: percu, mensualite: m })
        : null,
    effort:
      m !== null && saisi(percu) && (louer || saisi(loyer))
        ? effortMensuel(choix, { revenu: 0, loyer: loyer ?? 0, loyerPercu: percu, mensualite: m })
        : null,
    prixMax:
      revenuOk && saisi(apport) && saisi(percu) && (!louer || saisi(loyer))
        ? prixMaximum(choix, { revenu, loyer: loyer ?? 0, loyerPercu: percu, apport })
        : null,
    apportRestant:
      saisi(apport) && saisi(livrets) && saisi(depenses) ? apportRestant(apport, livrets, objectifMatelas(depenses)) : null,
  }
}

// ---------- mois et étapes ----------

const moisPrecedent = (mois: string) => {
  const [a, m] = mois.split('-').map(Number)
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`
}

/** Mois validés d'affilée (`AAAA-MM`) ; le mois en cours, pas encore validé, ne casse pas la série. */
export function serieMois(valides: string[], courant: string) {
  const faits = new Set(valides)
  let mois = faits.has(courant) ? courant : moisPrecedent(courant)
  let n = 0
  while (faits.has(mois)) {
    n++
    mois = moisPrecedent(mois)
  }
  return n
}

// ---------- import ----------

class Refus extends Error {}

type Obj = Record<string, unknown>
const objet = (v: unknown, ou: string): Obj => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Refus(`${ou} : un objet est attendu.`)
  return v as Obj
}
const liste = <T>(v: unknown, ou: string, f: (x: Obj, ou: string) => T): T[] => {
  if (!Array.isArray(v)) throw new Refus(`${ou} : une liste est attendue.`)
  return v.map((x, i) => f(objet(x, `${ou} n° ${i + 1}`), `${ou} n° ${i + 1}`))
}
const texte = (v: unknown, ou: string) => {
  if (typeof v !== 'string' || !v.trim()) throw new Refus(`${ou} : un texte est attendu.`)
  return v
}
const libre = (v: unknown, ou: string) => {
  if (v === undefined || v === null) return ''
  if (typeof v !== 'string') throw new Refus(`${ou} : un texte est attendu.`)
  return v
}
const nombre = (v: unknown, ou: string) => {
  if (!saisi(v as number)) throw new Refus(`${ou} : un nombre est attendu.`)
  return v as number
}

const liens = (v: unknown, ou: string): Lien[] =>
  liste(v ?? [], `${ou}, liens`, (l, o) => {
    const url = texte(l.url, `${o}, url`)
    if (!/^https:\/\//i.test(url)) throw new Refus(`${o} : seuls les liens https sont acceptés.`)
    return { texte: texte(l.texte, `${o}, texte`), url }
  })

const parts = (v: unknown, ou: string): Part[] => {
  const out = liste(v, ou, (p, o): Part => {
    const part = nombre(p.part, `${o}, part`)
    if (part < 0 || part > 1) throw new Refus(`${o} : la part va de 0 à 1.`)
    if (p.type !== 'livret' && p.type !== 'actions') throw new Refus(`${o} : le type vaut « livret » ou « actions ».`)
    return { nom: texte(p.nom, `${o}, nom`), ou: libre(p.ou, `${o}, ou`), part, type: p.type }
  })
  const total = out.reduce((s, p) => s + p.part, 0)
  if (Math.abs(total - 1) > 0.001) throw new Refus(`${ou} : la somme des parts doit valoir 1.`)
  return out
}

const qr = (x: Obj, o: string): Repere => ({ question: texte(x.question, `${o}, question`), reponse: texte(x.reponse, `${o}, réponse`) })

function lirePlan(raw: unknown): Plan {
  const p = objet(raw, 'Plan')
  if (p.version !== 1) throw new Refus('Version inconnue : « version » doit valoir 1.')

  const vus = new Set<string>()
  const etapes = liste(p.etapes, 'Étapes', (e, o) => {
    const id = texte(e.id, `${o}, id`)
    if (vus.has(id)) throw new Refus(`${o} : l'identifiant est déjà utilisé.`)
    vus.add(id)
    const details = e.details ?? []
    if (!Array.isArray(details)) throw new Refus(`${o}, détails : une liste est attendue.`)
    return {
      id,
      echeance: texte(e.echeance, `${o}, échéance`),
      titre: texte(e.titre, `${o}, titre`),
      details: details.map((d) => texte(d, `${o}, détails`)),
      liens: liens(e.liens, o),
    }
  })

  const rep = objet(p.repartition, 'Répartition')
  const comptes = objet(p.comptes, 'Comptes')
  const date = texte(comptes.date, 'Comptes, date')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Refus('Comptes, date : le format est AAAA-MM-JJ.')

  return {
    version: 1,
    etapes,
    repartition: {
      matelasIncomplet: parts(rep.matelasIncomplet, 'Répartition, matelas incomplet'),
      matelasPlein: parts(rep.matelasPlein, 'Répartition, matelas plein'),
    },
    comptes: {
      date,
      groupes: liste(comptes.groupes, 'Groupes de comptes', (g, o) => ({
        nom: texte(g.nom, `${o}, nom`),
        lignes: liste(g.lignes, `${o}, lignes`, (l, lo) => ({
          nom: texte(l.nom, `${lo}, nom`),
          detail: libre(l.detail, `${lo}, détail`),
          montant: nombre(l.montant, `${lo}, montant`),
        })),
      })),
    },
    reperes: liste(p.reperes, 'Repères', qr),
    explications: liste(p.explications ?? [], 'Explications', (x, o): Explication => ({ ...qr(x, o), liens: liens(x.liens, o) })),
  }
}

export type Validation = { ok: true; plan: Plan } | { ok: false; erreur: string }

export function validerPlan(json: string): Validation {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return { ok: false, erreur: 'Ce texte n’est pas un JSON valide. Vérifie qu’il est collé en entier.' }
  }
  try {
    return { ok: true, plan: lirePlan(raw) }
  } catch (e) {
    if (e instanceof Refus) return { ok: false, erreur: e.message }
    throw e
  }
}
