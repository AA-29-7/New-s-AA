/** Fichier → cases, pour `sheet.ts`. Excel (.xlsx) lu sans dépendance ; PDF avec pdf.js, chargé à la demande. */
import type { Cell } from './sheet'

/** Les entrées d'un zip, d'après son répertoire central. */
async function unzip(bytes: Uint8Array): Promise<Map<string, () => Promise<string>>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('Ce fichier n’est pas un classeur Excel lisible.')
  const out = new Map<string, () => Promise<string>>()
  let at = view.getUint32(end + 16, true)
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    const method = view.getUint16(at + 10, true)
    const size = view.getUint32(at + 20, true)
    const nameLength = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength))
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const data = bytes.slice(start, start + size)
    out.set(name, () =>
      method === 0
        ? Promise.resolve(new TextDecoder().decode(data))
        : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(),
    )
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return out
}

const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
    e[0] === '#'
      ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
      : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[e.toLowerCase()],
  )
const texts = (xml: string) => decode([...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join(''))
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
const column = (ref: string) => [...ref.replace(/\d/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

export async function readXlsx(bytes: Uint8Array): Promise<Cell[][]> {
  const files = await unzip(bytes)
  const read = async (name: string) => (await files.get(name)?.()) ?? ''
  const strings = [...(await read('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1]))
  const targets = new Map(
    [...(await read('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\s[^>]*>/g)].map((m) => [attr(m[0], 'Id'), attr(m[0], 'Target') ?? '']),
  )
  const sheets = [...(await read('xl/workbook.xml')).matchAll(/<sheet\s[^>]*>/g)].map((m) => targets.get(attr(m[0], 'r:id')) ?? '')
  return Promise.all(
    sheets.map(async (target) => {
      const xml = await read(target.startsWith('/') ? target.slice(1) : `xl/${target}`)
      const cells: Cell[] = []
      for (const [, head, inner] of xml.matchAll(/<c(\s[^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = attr(head, 'r')
        if (!ref || !inner) continue
        const type = attr(head, 't')
        const v = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1]
        const at = { x: column(ref), y: Number(ref.replace(/\D/g, '')) - 1 }
        if (type === 'inlineStr') cells.push({ ...at, text: texts(inner) })
        else if (v === undefined) continue
        else if (type === 's') cells.push({ ...at, text: strings[Number(v)] ?? '' })
        else if (type === 'str') cells.push({ ...at, text: decode(v) })
        else if (!type || type === 'n') cells.push({ ...at, text: v, num: cents(Number(v)) })
      }
      return cells.filter((c) => c.text.trim())
    }),
  )
}
const cents = (n: number) => Math.round(n * 100) / 100

export async function readPdf(bytes: Uint8Array): Promise<Cell[][]> {
  // Version « legacy » : les téléphones un peu anciens n'ont pas les dernières fonctions.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  const task = pdfjs.getDocument({ data: bytes })
  try {
    const doc = await task.promise
    const pages: Cell[][] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const height = page.getViewport({ scale: 1 }).height
      const { items } = await page.getTextContent()
      pages.push(
        items.flatMap((it) => ('str' in it && it.str.trim() ? [{ x: it.transform[4], y: height - it.transform[5], text: it.str.trim() }] : [])),
      )
    }
    return pages
  } finally {
    await task.destroy()
  }
}

/** Lit un classeur de voyages : le format se reconnaît aux premiers octets. */
export async function readSheetFile(file: File): Promise<{ pages: Cell[][]; centered: boolean }> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const head = String.fromCharCode(...bytes.subarray(0, 4))
  if (head === '%PDF') return { pages: await readPdf(bytes), centered: true }
  if (head.startsWith('PK')) return { pages: await readXlsx(bytes), centered: false }
  throw new Error('Choisis le fichier Excel (.xlsx) ou son PDF.')
}
