import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? css(join(dir, e.name)) : e.name.endsWith('.css') ? [join(dir, e.name)] : [],
  )

// Barre de défilement masquée = éléments coupés au bord, inaccessibles à la souris. Les listes passent à la ligne.
describe('styles', () => {
  it('aucune liste ne défile à l’horizontale', () => {
    expect(css('src').filter((f) => /overflow-x:\s*(auto|scroll)/.test(readFileSync(f, 'utf8')))).toEqual([])
  })
})
