// Alimentation automatique. Toutes les valeurs de ce fichier sont fictives.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { creerCle, deverrouiller, lireEnveloppe, ouvrir, sceller, type CleEnregistree } from '../../src/modules/finances/crypto'
import { ancien, avecReleve, lireReleve } from '../../src/modules/finances/releve'

const PHRASE = 'phrase fictive de test'
const releve = {
  version: 1, date: '2000-01-01', livrets: 111111, actions: 222222, depenses: null,
  groupes: [{ nom: 'Groupe-Fictif', lignes: [{ nom: 'Ligne-Fictive', detail: 'Detail-Fictif', montant: 333333 }] }],
}
const clair = JSON.stringify(releve)
const ENVOI = '2000-01-02T03:04:05.000Z'
const SECRETS = ['111111', '222222', '333333', 'Groupe-Fictif', 'Ligne-Fictive', 'Detail-Fictif']

let cle: CleEnregistree
let autre: CleEnregistree
beforeAll(async () => {
  cle = await creerCle(PHRASE)
  autre = await creerCle(PHRASE)
})

const alterer = (b64: string) => {
  const octets = Buffer.from(b64, 'base64')
  octets[5] ^= 1
  return octets.toString('base64')
}

describe('chiffrement', () => {
  it('aller-retour, avec la clé publique recalculée depuis la clé privée', async () => {
    const enveloppe = await sceller(clair, cle.publique, ENVOI)
    const ouverte = await deverrouiller(cle, PHRASE)
    expect(ouverte.publique).toBe(cle.publique)
    expect(ouverte.privee.extractable).toBe(false)
    expect(JSON.parse(await ouvrir(enveloppe, ouverte.privee))).toEqual(releve)
  })

  it('la clé privée enregistrée n’est pas lisible et la phrase n’y figure pas', () => {
    expect(JSON.stringify(cle)).not.toContain(PHRASE)
    expect(Object.keys(cle).sort()).toEqual(['iv', 'privee', 'publique', 'sel'])
    expect(cle.sel).not.toBe(autre.sel)
  })

  it('échoue avec une mauvaise phrase', async () => {
    await expect(deverrouiller(cle, 'une autre phrase fictive')).rejects.toThrow()
  })

  it('ignore une clé publique remplacée dans la base', async () => {
    expect((await deverrouiller({ ...cle, publique: autre.publique }, PHRASE)).publique).toBe(cle.publique)
  })

  it('échoue avec une mauvaise clé, un octet modifié ou une date modifiée', async () => {
    const enveloppe = await sceller(clair, cle.publique, ENVOI)
    const { privee } = await deverrouiller(cle, PHRASE)
    await expect(ouvrir(enveloppe, (await deverrouiller(autre, PHRASE)).privee)).rejects.toThrow()
    for (const champ of ['donnees', 'iv', 'sel'] as const) {
      await expect(ouvrir({ ...enveloppe, [champ]: alterer(enveloppe[champ]) }, privee)).rejects.toThrow()
    }
    await expect(ouvrir({ ...enveloppe, envoye: '2000-01-03T03:04:05.000Z' }, privee)).rejects.toThrow()
  })

  it('deux envois du même relevé diffèrent, sans rien de lisible, à taille masquée', async () => {
    const a = await sceller(clair, cle.publique, ENVOI)
    const b = await sceller(clair, cle.publique, ENVOI)
    for (const champ of ['cle', 'sel', 'iv', 'donnees'] as const) expect(a[champ]).not.toBe(b[champ])
    const tout = JSON.stringify(a) + ['cle', 'sel', 'iv', 'donnees'].map((c) => Buffer.from(a[c as 'iv'], 'base64').toString('latin1')).join('')
    for (const secret of SECRETS) expect(tout).not.toContain(secret)
    // 16 Ko de texte complété + 16 octets d'authentification.
    expect(Buffer.from(a.donnees, 'base64')).toHaveLength(16384 + 16)
    const long = await sceller('x'.repeat(16385), cle.publique, ENVOI)
    expect(Buffer.from(long.donnees, 'base64')).toHaveLength(32768 + 16)
  })
})

describe('forme de l’enveloppe', () => {
  it('accepte une vraie enveloppe', async () => {
    const e = await sceller(clair, cle.publique, ENVOI)
    expect(lireEnveloppe(JSON.stringify(e))).toEqual(e)
  })
  it('refuse le reste', async () => {
    const e = await sceller(clair, cle.publique, ENVOI)
    const refusees: unknown[] = [
      null, [], { ...e, v: 2 }, { ...e, envoye: 'hier' }, { ...e, envoye: '2000-01-02' }, { ...e, en_plus: 1 },
      { ...e, iv: 'AAAA' }, { ...e, cle: '***' }, { ...e, donnees: 'AAAA' }, { ...e, sel: undefined },
    ]
    for (const r of refusees) expect(() => lireEnveloppe(JSON.stringify(r))).toThrow()
    expect(() => lireEnveloppe('pas du json')).toThrow()
    expect(() => lireEnveloppe(' '.repeat(200 * 1024) + JSON.stringify(e))).toThrow()
  })
})

describe('relevé', () => {
  it('accepte la forme attendue', () => expect(lireReleve(clair)).toEqual(releve))
  it.each([
    ['version', { version: 2 }], ['date', { date: 'hier' }], ['montant', { livrets: '12' }], ['montant négatif', { actions: -1 }],
    ['groupes', { groupes: 'x' }], ['ligne', { groupes: [{ nom: 'g', lignes: [{ nom: 'n', detail: '', montant: null }] }] }],
    ['champ absent', { depenses: undefined }],
  ])('refuse : %s', (_l, patch) => {
    expect(() => lireReleve(JSON.stringify({ ...releve, ...patch }))).toThrow()
  })
  it('l’erreur ne cite aucun contenu', () => {
    for (const texte of [clair.slice(0, 120), JSON.stringify({ ...releve, livrets: 'Groupe-Fictif' })]) {
      try {
        lireReleve(texte)
        expect.unreachable()
      } catch (e) {
        for (const secret of SECRETS) expect((e as Error).message).not.toContain(secret)
      }
    }
  })
  it('remplit les montants, sauf ceux saisis à la main ou absents du relevé', () => {
    const r = avecReleve({ actions: 5, depenses: 7, revenu: 9 }, lireReleve(clair))
    expect(r.reglages).toEqual({ actions: 5, depenses: 7, revenu: 9, livrets: 111111 })
    expect(r.duReleve).toEqual(['livrets'])
    expect(r.remplaces).toEqual(['actions'])
    expect(avecReleve({ livrets: null }, null)).toEqual({ reglages: { livrets: null }, duReleve: [], remplaces: [] })
  })
  it('est ancien au-delà de 10 jours', () => {
    expect(ancien('2000-01-01', '2000-01-11')).toBe(false)
    expect(ancien('2000-01-01', '2000-01-12')).toBe(true)
  })
})

describe('date du relevé', () => {
  it('refuse une date impossible', () => {
    for (const date of ['2027-13-45', '2027-02-30']) {
      expect(() => lireReleve(JSON.stringify({ ...releve, date }))).toThrow('date')
    }
  })
})

describe('scripts', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fin-'))
  const dansDepot = 'releve-test-fictif.json'
  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
    rmSync(dansDepot, { force: true })
  })
  const fichier = (nom: string, contenu: string) => {
    const chemin = join(dir, nom)
    writeFileSync(chemin, contenu)
    return chemin
  }
  const lancer = (script: string, args: string[], env: Record<string, string> = {}) => {
    const r = spawnSync(process.execPath, [`scripts/${script}`, ...args], { env: { PATH: process.env.PATH!, ...env }, encoding: 'utf8' })
    const sortie = r.stdout + r.stderr
    for (const secret of SECRETS) expect(sortie).not.toContain(secret)
    return { code: r.status, sortie: sortie.trim() }
  }
  const seal = (entree: string, sortie: string) => lancer('finances-seal.mjs', [entree, sortie], { FINANCES_PUBLIC_KEY: cle.publique })

  it('chiffre un relevé et n’affiche que « Relevé chiffré »', async () => {
    const sortie = join(dir, 'releve.enc.json')
    expect(seal(fichier('releve.json', clair), sortie)).toEqual({ code: 0, sortie: 'Relevé chiffré' })
    const enveloppe = lireEnveloppe(readFileSync(sortie, 'utf8'))
    expect(JSON.parse(await ouvrir(enveloppe, (await deverrouiller(cle, PHRASE)).privee))).toEqual(releve)
  })

  it('refuse d’écrire si le relevé en clair est dans un dépôt, même par un lien', () => {
    writeFileSync(dansDepot, clair)
    symlinkSync(join(process.cwd(), dansDepot), join(dir, 'lien.json'))
    for (const entree of [dansDepot, join(dir, 'lien.json')]) {
      const r = seal(entree, join(dir, 'non.json'))
      expect(r.code).toBe(1)
      expect(r.sortie).toContain('dépôt')
    }
    expect(existsSync(join(dir, 'non.json'))).toBe(false)
  })

  it('les erreurs ne citent rien', () => {
    for (const contenu of [clair.slice(0, 150), JSON.stringify({ ...releve, livrets: 'Groupe-Fictif' })]) {
      expect(seal(fichier('faux.json', contenu), join(dir, 'x.json')).code).toBe(1)
    }
    expect(lancer('finances-seal.mjs', [fichier('r2.json', clair), join(dir, 'x.json')], { FINANCES_PUBLIC_KEY: 'faux' }).code).toBe(1)
    expect(lancer('finances-seal.mjs', []).code).toBe(1)
  })

  it('l’import refuse un autre projet, une enveloppe invalide et un lien', () => {
    const invalide = fichier('invalide.json', clair)
    expect(lancer('import-finances.mjs', [invalide], { FIREBASE_PROJECT: 'mon-projet-prod' }).sortie).toContain('préprod')
    expect(lancer('import-finances.mjs', [invalide], { FIREBASE_PROJECT: 'demo-x' })).toEqual({ code: 1, sortie: 'Enveloppe invalide.' })
    symlinkSync(invalide, join(dir, 'lien2.json'))
    expect(lancer('import-finances.mjs', [join(dir, 'lien2.json')], { FIREBASE_PROJECT: 'demo-x' }).code).toBe(1)
  })
})
