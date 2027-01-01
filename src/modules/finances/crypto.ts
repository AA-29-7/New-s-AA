/**
 * Chiffrement de l'alimentation automatique (Web Crypto seulement), partagé par l'application et les scripts.
 * Les scripts Node importent ce fichier tel quel : aucun import, syntaxe effaçable uniquement.
 */
export const ITERATIONS = 600_000
export const BLOC = 16 * 1024
export const TAILLE_MAX = 200 * 1024
const INFO = 'qg-finances-v1'
const COURBE = { name: 'ECDH', namedCurve: 'P-256' } as const

/** Rangé dans `financeDocs/<uid>_cle` : la clé privée n'y est que chiffrée par la phrase. */
export interface CleEnregistree { publique: string; privee: string; sel: string; iv: string }
export interface Enveloppe { v: 1; envoye: string; cle: string; sel: string; iv: string; donnees: string }
export interface CleOuverte { privee: CryptoKey; publique: string }

type Octets = Uint8Array<ArrayBuffer>

const utf8 = (s: string): Octets => new TextEncoder().encode(s)
const hasard = (n: number): Octets => crypto.getRandomValues(new Uint8Array(n))

export function enBase64(source: ArrayBuffer | Uint8Array): string {
  const octets = new Uint8Array(source)
  let s = ''
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(s)
}
const deBase64 = (s: string): Octets => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function clePhrase(phrase: string, sel: Octets) {
  const base = await crypto.subtle.importKey('raw', utf8(phrase.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: ITERATIONS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Clé publique (point brut, base64) d'une clé privée exportable : aucune valeur venue de la base. */
async function publiqueDe(privee: CryptoKey) {
  const { x, y } = await crypto.subtle.exportKey('jwk', privee)
  const url = (s: string) => deBase64(s.replace(/-/g, '+').replace(/_/g, '/'))
  return enBase64(new Uint8Array([4, ...url(x!), ...url(y!)]))
}

export async function creerCle(phrase: string): Promise<CleEnregistree> {
  const paire = await crypto.subtle.generateKey(COURBE, true, ['deriveBits'])
  const sel = hasard(16)
  const iv = hasard(12)
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', paire.privateKey)
  const privee = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await clePhrase(phrase, sel), pkcs8)
  return {
    publique: enBase64(await crypto.subtle.exportKey('raw', paire.publicKey)),
    privee: enBase64(privee),
    sel: enBase64(sel),
    iv: enBase64(iv),
  }
}

/** Échoue si la phrase est fausse. La clé rendue n'est pas extractible. */
export async function deverrouiller(cle: CleEnregistree, phrase: string): Promise<CleOuverte> {
  const pkcs8 = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: deBase64(cle.iv) },
    await clePhrase(phrase, deBase64(cle.sel)),
    deBase64(cle.privee),
  )
  const importer = (exportable: boolean) => crypto.subtle.importKey('pkcs8', pkcs8, COURBE, exportable, ['deriveBits'])
  const publique = await publiqueDe(await importer(true))
  return { privee: await importer(false), publique }
}

async function cleMessage(privee: CryptoKey, publique: string, sel: Octets) {
  const autre = await crypto.subtle.importKey('raw', deBase64(publique), COURBE, false, [])
  const secret = await crypto.subtle.deriveBits({ name: 'ECDH', public: autre }, privee, 256)
  const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: sel, info: utf8(INFO) },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** La version et la date d'envoi sont authentifiées. */
const associees = (v: number, envoye: string) => utf8(JSON.stringify([v, envoye]))

/** Espaces ajoutés jusqu'au multiple de 16 Ko : la taille ne dit rien du contenu. `JSON.parse` les ignore. */
function completer(texte: string): Octets {
  const octets = utf8(texte)
  const out = new Uint8Array(Math.max(1, Math.ceil(octets.length / BLOC)) * BLOC).fill(32)
  out.set(octets)
  return out
}

export async function sceller(texte: string, publique: string, envoye: string): Promise<Enveloppe> {
  const ephemere = await crypto.subtle.generateKey(COURBE, false, ['deriveBits'])
  const sel = hasard(16)
  const iv = hasard(12)
  const cle = await cleMessage(ephemere.privateKey, publique, sel)
  const donnees = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: associees(1, envoye) }, cle, completer(texte))
  return {
    v: 1,
    envoye,
    cle: enBase64(await crypto.subtle.exportKey('raw', ephemere.publicKey)),
    sel: enBase64(sel),
    iv: enBase64(iv),
    donnees: enBase64(donnees),
  }
}

export async function ouvrir(e: Enveloppe, privee: CryptoKey): Promise<string> {
  const cle = await cleMessage(privee, e.cle, deBase64(e.sel))
  const clair = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: deBase64(e.iv), additionalData: associees(e.v, e.envoye) },
    cle,
    deBase64(e.donnees),
  )
  return new TextDecoder().decode(clair).trimEnd()
}

/** Contrôle la forme d'une enveloppe reçue ; lève une erreur sans contenu. */
export function lireEnveloppe(texte: string): Enveloppe {
  const refus = () => new Error('Enveloppe invalide.')
  if (texte.length > TAILLE_MAX) throw new Error('Enveloppe trop grande.')
  let e: Record<string, unknown>
  try {
    e = JSON.parse(texte)
  } catch {
    throw refus()
  }
  if (!e || typeof e !== 'object' || Object.keys(e).sort().join() !== 'cle,donnees,envoye,iv,sel,v' || e.v !== 1) throw refus()
  const octets = (v: unknown) => (typeof v === 'string' && v.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(v) ? deBase64(v).length : -1)
  const date = typeof e.envoye === 'string' ? new Date(e.envoye) : null
  if (!date || Number.isNaN(date.getTime()) || date.toISOString() !== e.envoye) throw refus()
  const donnees = octets(e.donnees) - 16
  if (octets(e.cle) !== 65 || octets(e.sel) !== 16 || octets(e.iv) !== 12 || donnees <= 0 || donnees % BLOC !== 0) throw refus()
  return e as unknown as Enveloppe
}
