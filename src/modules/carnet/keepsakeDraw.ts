/**
 * Dessin de l'affiche et de la vidéo sur un canvas, dans le style d'un carnet collé :
 * papier scotché, polaroïds, étapes reliées par des pointillés. Les couleurs viennent
 * des tokens de la charte.
 */
import { dayGrid, MAX_STOPS, type Moment, type Scene, type Stop } from './keepsake'

export interface Story {
  title: string
  dates: string
  flag: string
  /** « 10 jours · 5 étapes · 20 photos » */
  facts: string
  /** « Voyage n° 3 de votre collection » */
  badge: string
  stops: Stop[]
  moments: Moment[]
  days: { day: string; text: string }[]
  quotes: { who: string; text: string }[]
}

export type Images = Map<string, HTMLImageElement>
type Ctx = CanvasRenderingContext2D

/** Les tokens ne sont pas lisibles par le canvas : on les relit sur la page. */
export function palette() {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    paper: v('--sticker-coral'),
    card: v('--color-on-accent'),
    note: v('--sticker-peach'),
    tape: v('--sticker-mint'),
    tape2: v('--sticker-mist'),
    ink: v('--sticker-ink'),
    accent: v('--antoine-base'),
    accent2: v('--alex-base'),
    font: v('--font-sans'),
    emoji: v('--font-emoji'),
  }
}
export type Palette = ReturnType<typeof palette>

/** Charge les photos et la police avant de dessiner. Une photo illisible est ignorée. */
export async function prepare(story: Story, pal: Palette): Promise<Images> {
  const photos = [...story.moments.map((m) => m.photo), ...story.stops.flatMap((s) => (s.photo ? [s.photo] : []))]
  const images: Images = new Map()
  await Promise.all(
    photos.map(async (p) => {
      const img = new Image()
      img.src = p.data ?? ''
      try {
        await img.decode()
        images.set(p.id, img)
      } catch {
        /* photo illisible */
      }
    }),
  )
  await Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 40px ${pal.font}`)))
  return images
}

/* ---------- Éléments de collage ---------- */
const font = (ctx: Ctx, pal: Palette, size: number, weight = 700) => (ctx.font = `${weight} ${size}px ${pal.font}`)

/** Écrit sur une ligne, en réduisant la taille pour tenir dans `max`. */
function line(ctx: Ctx, pal: Palette, text: string, x: number, y: number, max: number, size: number, weight = 700, color = pal.ink, align: CanvasTextAlign = 'center') {
  let s = size
  do font(ctx, pal, s, weight)
  while (ctx.measureText(text).width > max && (s -= 2) > size * 0.6)
  let out = text
  while (ctx.measureText(out).width > max && out.length > 1) out = `${out.slice(0, -2).trimEnd()}…`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(out, x, y)
}

/** Texte sur plusieurs lignes centrées ; renvoie la hauteur occupée. */
function paragraph(ctx: Ctx, pal: Palette, text: string, x: number, y: number, max: number, size: number, maxLines: number) {
  font(ctx, pal, size, 700)
  const lines: string[] = ['']
  for (const word of text.split(/ +/)) {
    const next = `${lines[lines.length - 1]} ${word}`.trim()
    if (ctx.measureText(next).width <= max || !lines[lines.length - 1]) lines[lines.length - 1] = next
    else lines.push(word)
  }
  const shown = lines.slice(0, maxLines)
  if (lines.length > maxLines) shown[maxLines - 1] += '…'
  shown.forEach((l, i) => line(ctx, pal, l, x, y + i * size * 1.35, max, size))
  return shown.length * size * 1.35
}

function emoji(ctx: Ctx, pal: Palette, char: string, x: number, y: number, size: number) {
  ctx.font = `${size}px ${pal.emoji}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = pal.ink
  ctx.fillText(char, x, y)
}

function turned(ctx: Ctx, x: number, y: number, degrees: number, draw: () => void) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((degrees * Math.PI) / 180)
  draw()
  ctx.restore()
}

/** Bande de papier déchiré avec un titre. */
function strip(ctx: Ctx, pal: Palette, x: number, y: number, w: number, h: number, degrees: number, text: string, size: number) {
  turned(ctx, x, y, degrees, () => {
    ctx.fillStyle = pal.note
    ctx.beginPath()
    ctx.moveTo(-w / 2, -h / 2)
    ctx.lineTo(w / 2, -h / 2)
    for (let i = 0; i <= 6; i++) ctx.lineTo(w / 2 - (i % 2) * h * 0.14, -h / 2 + (h * i) / 6)
    ctx.lineTo(-w / 2, h / 2)
    for (let i = 6; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2) * h * 0.14, -h / 2 + (h * i) / 6)
    ctx.fill()
    line(ctx, pal, text, 0, 0, w * 0.88, size, 800, pal.accent)
  })
}

/** Image recadrée pour remplir le rectangle ; `zoom` donne le lent travelling de la vidéo. */
function cover(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1) {
  const scale = Math.max(w / img.width, h / img.height) * zoom
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

function polaroid(ctx: Ctx, pal: Palette, img: HTMLImageElement | undefined, x: number, y: number, w: number, degrees: number, caption: string, zoom = 1) {
  const pad = w * 0.05
  const inner = w - pad * 2
  const h = pad + inner + w * 0.18
  turned(ctx, x, y, degrees, () => {
    ctx.shadowColor = pal.ink
    ctx.shadowBlur = w * 0.02
    ctx.fillStyle = pal.card
    ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.shadowBlur = 0
    if (img) cover(ctx, img, -w / 2 + pad, -h / 2 + pad, inner, inner, zoom)
    if (caption) line(ctx, pal, caption, 0, h / 2 - w * 0.09, inner, w * 0.07)
    ctx.globalAlpha *= 0.85
    ctx.fillStyle = pal.tape
    ctx.rotate(-0.06)
    ctx.fillRect(-w * 0.16, -h / 2 - w * 0.04, w * 0.32, w * 0.09)
  })
}

/** Jusqu'à `MAX_STOPS` étapes, réparties sur tout le parcours. */
const spread = (stops: Stop[]) =>
  stops.length <= MAX_STOPS ? stops : Array.from({ length: MAX_STOPS }, (_, i) => stops[Math.round((i * (stops.length - 1)) / (MAX_STOPS - 1))])

/** Les étapes en rond, reliées par des pointillés ; `progress` les fait apparaître une à une. */
function route(ctx: Ctx, pal: Palette, images: Images, stops: Stop[], at: (i: number, n: number) => [number, number], r: number, progress = 1) {
  const shown = spread(stops)
  const points = shown.map((_, i) => at(i, shown.length))
  const reached = progress * (shown.length - 1)
  ctx.save()
  ctx.strokeStyle = pal.accent
  ctx.lineWidth = r * 0.07
  ctx.setLineDash([r * 0.08, r * 0.14])
  ctx.lineCap = 'round'
  for (let i = 0; i + 1 < points.length; i++) {
    const part = Math.min(1, Math.max(0, reached - i))
    if (!part) break
    const [ax, ay] = points[i]
    const [bx, by] = points[i + 1]
    const cx = (ax + bx) / 2
    const cy = Math.min(ay, by) - r * 0.9
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    for (let t = 0.05; t <= part + 0.001; t += 0.05)
      ctx.lineTo((1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by)
    ctx.stroke()
  }
  ctx.restore()
  shown.forEach((stop, i) => {
    if (i > reached + 0.001) return
    const [x, y] = points[i]
    const img = stop.photo && images.get(stop.photo.id)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = pal.card
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, y, r * 0.91, 0, Math.PI * 2)
    ctx.clip()
    if (img) cover(ctx, img, x - r, y - r, r * 2, r * 2)
    else emoji(ctx, pal, '📍', x, y, r)
    ctx.restore()
    emoji(ctx, pal, '📍', x, y - r * 1.15, r * 0.55)
    line(ctx, pal, stop.name, x, y + r * 1.3, r * 2.5, r * 0.34, 800, pal.accent)
  })
}

const paint = (ctx: Ctx, pal: Palette, w: number, h: number) => {
  ctx.fillStyle = pal.paper
  ctx.fillRect(0, 0, w, h)
}

/* ---------- Affiche (A4) ---------- */
export const POSTER = { width: 1240, height: 1754, scale: 2 }

export function drawPoster(ctx: Ctx, pal: Palette, images: Images, s: Story) {
  const { width: w, height: h } = POSTER
  ctx.setTransform(POSTER.scale, 0, 0, POSTER.scale, 0, 0)
  paint(ctx, pal, w, h)
  strip(ctx, pal, w / 2, 105, 900, 130, -1.5, s.title, 88)
  line(ctx, pal, `${s.flag}  ${s.dates}`, w / 2, 215, w - 120, 36, 700)

  const top = s.moments.slice(0, 3)
  const tilt = [-6, 3, -3]
  top.forEach((m, i) => polaroid(ctx, pal, images.get(m.photo.id), (w * (i + 1)) / (top.length + 1), 430, 290, tilt[i], m.title))

  let y = 660
  if (s.stops.length > 0) {
    strip(ctx, pal, 250, y, 380, 76, -3, 'Notre itinéraire', 40)
    route(ctx, pal, images, s.stops, (i, n) => [n === 1 ? w / 2 : 130 + (i * (w - 260)) / (n - 1), y + 145 + (i % 2) * 45], 68)
    y += 335
  }

  // Les jours tiennent entre l'itinéraire et les souvenirs.
  const space = h - 360 - y - 60
  if (s.days.length && space >= 30) {
    const grid = dayGrid(s.days.length, space)
    const cell = (w - 140 - (grid.columns - 1) * 20) / grid.columns
    const size = Math.min(24, grid.height * 0.6)
    const label = grid.columns === 1 ? 220 : 110
    strip(ctx, pal, 250, y, 380, 70, -3, 'Notre voyage', 36)
    const rows = s.days.slice(0, grid.shown)
    if (grid.hidden) rows.push({ day: '', text: `+ ${grid.hidden} jours` })
    rows.forEach((d, i) => {
      const x = 70 + Math.floor(i / grid.perColumn) * (cell + 20)
      const top = y + 55 + (i % grid.perColumn) * grid.height
      ctx.fillStyle = (i % grid.perColumn) % 2 ? pal.tape2 : pal.note
      ctx.fillRect(x, top, cell, grid.height - 2)
      line(ctx, pal, d.day, x + 20, top + grid.height / 2, label - 20, size, 800, pal.ink, 'left')
      line(ctx, pal, d.text, x + 20 + label, top + grid.height / 2, cell - label - 40, size, 500, pal.ink, 'left')
    })
  }

  let q = h - 325
  for (const quote of s.quotes.slice(0, 2)) {
    q += paragraph(ctx, pal, `«\u00a0${quote.text}\u00a0»`, w / 2, q, w - 200, 26, 2)
    if (quote.who) line(ctx, pal, quote.who, w / 2, q, w - 200, 22, 800, pal.accent2)
    q += quote.who ? 38 : 16
  }
  line(ctx, pal, s.facts, w / 2, h - 85, w - 120, 34, 800, pal.accent2)
  line(ctx, pal, s.badge, w / 2, h - 40, w - 120, 24, 700)
}

/* ---------- Vidéo (vertical) ---------- */
export const VIDEO = { width: 720, height: 1280 }

export function drawScene(ctx: Ctx, pal: Palette, images: Images, s: Story, scene: Scene, progress: number) {
  const { width: w, height: h } = VIDEO
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  paint(ctx, pal, w, h)
  ctx.globalAlpha = Math.min(1, progress * scene.seconds * 3)
  const slide = (1 - Math.min(1, progress * scene.seconds * 2)) ** 2 * 60

  if (scene.kind === 'title') {
    const [a, b] = s.moments
    if (a) polaroid(ctx, pal, images.get(a.photo.id), 230 - slide, 270, 360, -8, '')
    if (b) polaroid(ctx, pal, images.get(b.photo.id), 500 + slide, 1060, 340, 6, '')
    strip(ctx, pal, w / 2, 610, 640, 150, -2, s.title, 84)
    line(ctx, pal, s.dates, w / 2, 730, w - 80, 36)
    emoji(ctx, pal, s.flag, w / 2, 810, 70)
  } else if (scene.kind === 'route') {
    strip(ctx, pal, w / 2, 130, 520, 100, -2, 'Notre itinéraire', 52)
    route(ctx, pal, images, s.stops, (i, n) => [i % 2 ? 500 : 220, 300 + (i * 800) / Math.max(1, n - 1)], 84, Math.min(1, progress * 1.25))
  } else if (scene.kind === 'photo') {
    const m = s.moments[scene.n]
    polaroid(ctx, pal, images.get(m.photo.id), w / 2 + slide, 620, 660, scene.n % 2 ? 2.5 : -2.5, m.title, 1 + progress * 0.12)
    line(ctx, pal, s.title, w / 2, 1180, w - 80, 34, 800, pal.accent)
  } else if (scene.kind === 'memories') {
    strip(ctx, pal, w / 2, 230, 600, 110, -2, 'Nos souvenirs préférés', 50)
    let y = 450
    for (const quote of s.quotes.slice(0, 2)) {
      y += paragraph(ctx, pal, `«\u00a0${quote.text}\u00a0»`, w / 2, y + slide, w - 120, 42, 5)
      line(ctx, pal, quote.who, w / 2, y + 10, w - 120, 34, 800, pal.accent2)
      y += 130
    }
  } else {
    emoji(ctx, pal, s.flag, w / 2, 420, 150)
    strip(ctx, pal, w / 2, 620, 640, 140, -2, s.title, 80)
    line(ctx, pal, s.facts, w / 2, 760, w - 80, 36, 800, pal.accent2)
    line(ctx, pal, s.badge, w / 2, 830, w - 80, 30)
  }
  ctx.globalAlpha = 1
}
