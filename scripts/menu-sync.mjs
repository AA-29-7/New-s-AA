// Importe les recettes déposées dans Drive par la tâche planifiée, puis réécrit le profil de goûts.
// Usage : node scripts/menu-sync.mjs            (MENU_DRIVE_FOLDER_ID + clé de service)
//         node scripts/menu-sync.mjs --dry-run <fichier>   (lit un fichier, sans réseau)
// Dépôt et journaux publics : n'afficher que des nombres, jamais un nom, un identifiant ou un contenu.
import { readFileSync } from 'node:fs'
import { buildProfile, folderId, parseFile, planIdeas } from '../src/modules/menu/ideas.ts'

const project = process.env.FIREBASE_PROJECT || 'new-aa-s-preprod'
const hid = process.env.HID || 'foyer'
const folder = folderId(process.env.MENU_DRIVE_FOLDER_ID)
const DRIVE = 'https://www.googleapis.com/drive/v3/files'
const DOC = 'application/vnd.google-apps.document'
// Seul ce document est réécrit ; « Profil Menu », écrit à la main, n'est jamais touché.
const PROFILE = 'Profil Menu (auto)'
/** Erreur dont le message peut être affiché sans rien révéler. */
class Known extends Error {}

async function main() {
  const [flag, path] = process.argv.slice(2)
  if (flag === '--dry-run') {
    const file = parseFile(readFileSync(path, 'utf8'))
    return console.log(`${file.recipes.length} recettes lisibles, ${file.fills.length} à compléter`)
  }
  if (!folder) throw new Known('MENU_DRIVE_FOLDER_ID absent.')
  if (!/preprod|demo/.test(project)) throw new Known(`Projet refusé (préprod ou démo seulement).`)

  const { GoogleAuth } = await import('google-auth-library')
  const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/drive'] })
  const drive = await auth.getClient()
  const list = await drive.request({
    url: DRIVE,
    params: { q: `'${folder.replace(/'/g, '')}' in parents and trashed = false`, fields: 'files(id,name,mimeType)', pageSize: 1000 },
  })
  const files = list.data.files ?? []
  const read = async (f) => {
    const url = f.mimeType === DOC ? `${DRIVE}/${f.id}/export` : `${DRIVE}/${f.id}`
    const params = f.mimeType === DOC ? { mimeType: 'text/plain' } : { alt: 'media' }
    return String((await drive.request({ url, params, responseType: 'text' })).data).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  }

  const profile = files.find((f) => f.name === PROFILE)
  if (!profile) {
    // Diagnostic sans nom ni identifiant : des oui/non, des nombres et un code d'erreur.
    const seen = await drive.request({ url: `${DRIVE}/${encodeURIComponent(folder)}`, params: { fields: 'id' } }).then(
      () => 'oui',
      (e) => `non (${e.response?.status ?? e.code})`,
    )
    const own = (await auth.getCredentials()).client_email?.startsWith('firebase-adminsdk') ? 'oui' : 'non'
    console.error(`Dossier visible : ${seen} ; fichiers vus : ${files.length} ; compte firebase-adminsdk : ${own}.`)
    throw new Known('Document de profil introuvable dans le dossier.')
  }

  const { openMenu } = await import('../src/lib/data/admin.mjs')
  const store = await openMenu(project, hid)

  // Le dernier fichier déposé (la date est dans le nom). Le relire n'ajoute rien.
  const latest = files.filter((f) => /^recettes-\d{4}-\d{2}-\d{2}/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name)).at(-1)
  let failed
  if (latest) {
    try {
      const plan = planIdeas(parseFile(await read(latest)), store, Date.now())
      await store.apply(plan)
      for (const { id, ingredients } of plan.complete) store.recipes.find((r) => r.id === id).ingredients = ingredients
      console.log(`${plan.add.length} idées ajoutées, ${plan.expire.length} périmées, ${plan.complete.length} recettes complétées`)
    } catch (e) {
      failed = e // le profil est tout de même mis à jour
    }
  } else console.log('Aucun fichier de recettes.')

  await drive.request({
    url: `https://www.googleapis.com/upload/drive/v3/files/${profile.id}`,
    method: 'PATCH',
    params: { uploadType: 'media' },
    headers: { 'Content-Type': 'text/plain; charset=UTF-8' },
    body: buildProfile(store),
  })
  console.log('Profil mis à jour.')
  if (failed) throw failed
}

main().catch((e) => {
  const known = e instanceof Known || /rien n’est modifié/.test(e.message)
  console.error(known ? e.message : `Échec (${e.response?.status ?? e.code ?? e.name}).`)
  process.exitCode = 1
})
