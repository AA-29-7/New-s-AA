import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Toutes les feuilles finissent dans le même CSS : une classe de base définie deux fois se mélange. */
const baseClasses = (file: string) => [...readFileSync(file, 'utf8').matchAll(/^\s*\.([A-Za-z][\w-]*)\s*\{/gm)].map((m) => m[1])
const moduleSheets = readdirSync('src/modules', { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.css'))
  .map((f) => `src/modules/${f}`)

describe('styles de l’accueil', () => {
  it('ne partagent aucune classe avec un module', () => {
    const home = new Set(baseClasses('src/shared/home/home.css'))
    const shared = moduleSheets.flatMap((f) => baseClasses(f).filter((c) => home.has(c)).map((c) => `${f} .${c}`))
    expect(shared).toEqual([])
  })
})
