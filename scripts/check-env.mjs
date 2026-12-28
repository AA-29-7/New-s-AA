// Refuse de construire un site qui ne pourrait pas démarrer : Firebase exige ces variables.
import { pathToFileURL } from 'node:url'

const REQUIRED = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
]

/** Noms des variables absentes ou vides. */
export const missingConfig = (env) => REQUIRED.filter((name) => !env[name]?.trim())

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const missing = missingConfig(process.env)
  if (missing.length) {
    console.error(`Configuration Firebase absente : ${missing.join(', ')}.`)
    console.error('À créer dans GitHub : Settings → Secrets and variables → Actions → onglet Variables.')
    process.exit(1)
  }
}
