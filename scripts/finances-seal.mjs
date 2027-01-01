// Chiffre un relevé pour l'application (tâche planifiée).
// Usage : FINANCES_PUBLIC_KEY=<clé publique> node scripts/finances-seal.mjs <releve.json> <sortie>
// Le relevé en clair reste hors de tout dépôt. Rien de son contenu n'est affiché.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { sceller } from '../src/modules/finances/crypto.ts'
import { lireReleve } from '../src/modules/finances/releve.ts'

const MAX_CLAIR = 128 * 1024

class Refus extends Error {}

const dansUnDepot = (chemin) => {
  for (let d = dirname(chemin); ; d = dirname(d)) {
    if (existsSync(join(d, '.git'))) return true
    if (d === dirname(d)) return false
  }
}

try {
  const [entree, sortie] = process.argv.slice(2)
  const publique = process.env.FINANCES_PUBLIC_KEY?.trim()
  if (!entree || !sortie) throw new Refus('Usage : node scripts/finances-seal.mjs <releve.json> <sortie>')
  if (!publique) throw new Refus('FINANCES_PUBLIC_KEY est absente.')
  const reel = realpathSync(entree)
  if (dansUnDepot(reel)) throw new Refus('Le relevé en clair est dans un dépôt : déplace-le hors du dépôt.')
  const texte = readFileSync(reel, 'utf8')
  if (Buffer.byteLength(texte) > MAX_CLAIR) throw new Refus('Relevé trop grand.')
  let releve
  try {
    releve = lireReleve(texte)
  } catch (e) {
    throw new Refus(e.message)
  }
  const enveloppe = await sceller(JSON.stringify(releve), publique, new Date().toISOString())
  writeFileSync(sortie, JSON.stringify(enveloppe))
  console.log('Relevé chiffré')
} catch (e) {
  // Seuls nos messages sont affichés : les autres peuvent citer le contenu.
  console.error(e instanceof Refus ? e.message : 'Échec du chiffrement.')
  process.exitCode = 1
}
