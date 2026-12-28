import { describe, expect, it } from 'vitest'
import { missingConfig } from '../../scripts/check-env.mjs'

const full = {
  VITE_FIREBASE_API_KEY: 'k',
  VITE_FIREBASE_AUTH_DOMAIN: 'd',
  VITE_FIREBASE_PROJECT_ID: 'p',
  VITE_FIREBASE_APP_ID: 'a',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'm',
}

describe('configuration de déploiement', () => {
  it('liste les variables Firebase absentes ou vides', () => {
    expect(missingConfig({})).toHaveLength(5)
    expect(missingConfig(full)).toEqual([])
    expect(missingConfig({ ...full, VITE_FIREBASE_APP_ID: '  ' })).toEqual(['VITE_FIREBASE_APP_ID'])
  })
})
