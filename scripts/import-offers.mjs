// Importe une liste d'offres (JSON rendu par Claude) dans Discover.
// Usage : node scripts/import-offers.mjs <fichier> [--dry-run]
// LISTED_AT : date de la liste, en secondes (date du commit).
// Dépôt public : n'afficher que des nombres.
import { readFileSync } from 'node:fs'
import { planImport } from '../src/modules/carnet/autoOffers.ts'

const project = process.env.FIREBASE_PROJECT || 'new-aa-s-preprod'
const hid = process.env.HID || 'foyer'
const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const file = args.find((a) => !a.startsWith('--'))

try {
  if (!file) throw new Error('Usage : node scripts/import-offers.mjs <fichier> [--dry-run]')
  if (!/preprod|demo/.test(project)) throw new Error(`Projet refusé : ${project} (préprod ou démo seulement).`)
  const answer = readFileSync(file, 'utf8')
  if (dryRun) {
    console.log(`${planImport(answer, [], { saved: [], dismissed: [] }, Date.now()).add.length} offres lisibles`)
  } else {
    const { openOffers } = await import('../src/lib/data/admin.mjs')
    const store = await openOffers(project, hid)
    const plan = planImport(answer, store.existing, store.prefs, Date.now(), Number(process.env.LISTED_AT) * 1000 || Date.now())
    await store.apply(plan)
    console.log(`${plan.add.length} ajoutées, ${plan.remove.length} retirées, ${plan.hide.length} masquées`)
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
