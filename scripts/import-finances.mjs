// Dépose le relevé chiffré (poussé sur `claude/finances`) dans Firestore. Rien n'est déchiffré ici.
// Usage : node scripts/import-finances.mjs <releve.enc.json>
// Dépôt et journaux publics : n'afficher que des messages sans contenu.
import { lstatSync, readFileSync } from 'node:fs'
import { lireEnveloppe, TAILLE_MAX } from '../src/modules/finances/crypto.ts'

const project = process.env.FIREBASE_PROJECT || 'new-aa-s-preprod'
const hid = process.env.HID || 'foyer'
const file = process.argv[2]

class Refus extends Error {}

try {
  if (!file) throw new Refus('Usage : node scripts/import-finances.mjs <releve.enc.json>')
  if (project !== 'new-aa-s-preprod' && !project.startsWith('demo-')) throw new Refus('Projet refusé (préprod ou démo seulement).')
  // Un lien pourrait désigner un autre fichier de la machine.
  const infos = lstatSync(file)
  if (!infos.isFile() || infos.size > TAILLE_MAX) throw new Refus('Enveloppe invalide.')
  let enveloppe
  try {
    enveloppe = lireEnveloppe(readFileSync(file, 'utf8'))
  } catch (e) {
    throw new Refus(e.message)
  }
  // Une date future bloquerait tous les relevés suivants (un jour de marge pour les horloges).
  if (Date.parse(enveloppe.envoye) > Date.now() + 86_400_000) throw new Refus('Enveloppe datée dans le futur.')
  const { openFinances } = await import('../src/lib/data/admin.mjs')
  const store = await openFinances(project, hid)
  console.log((await store.deposer(enveloppe)) ? 'Relevé importé' : 'Enveloppe plus ancienne : ignorée.')
} catch (e) {
  console.error(e instanceof Refus ? e.message : 'Échec de l’import.')
  process.exitCode = 1
}
