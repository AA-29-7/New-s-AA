import type { PointerEvent } from 'react'
import { euros } from '../format'

const W = 300
const H = 100

interface Props {
  /** Patrimoine mois par mois : hypothèses basse, centrale, haute. */
  series: [number[], number[], number[]]
  year: number
  onYear: (y: number) => void
}

/** Courbe centrale et zone entre basse et haute, en SVG ; survol ou doigt pour choisir l'année. */
export function Chart({ series: [low, mid, high], year, onYear }: Props) {
  const months = mid.length - 1
  const years = months / 12
  const top = Math.max(1, ...high)
  const x = (m: number) => (m / months) * W
  const y = (v: number) => H - (v / top) * H
  const line = (s: number[]) => s.map((v, m) => `${x(m).toFixed(2)},${y(v).toFixed(2)}`)
  const band = `M${line(high).join(' L')} L${line(low).reverse().join(' L')} Z`

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    onYear(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * years))
  }

  return (
    <figure className="fin__chart">
      <figcaption className="meta">Échelle : de 0 à {euros(top)}</figcaption>
      <div className="fin__plot" onPointerDown={pick} onPointerMove={pick}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Projection du patrimoine sur ${years} ans`}>
          {[0, 0.5, 1].map((g) => (
            <line key={g} className="fin__grid" x1={0} x2={W} y1={g * H} y2={g * H} />
          ))}
          <path className="fin__band" d={band} />
          <path className="fin__line" d={`M${line(mid).join(' L')}`} />
          <line className="fin__cursor" x1={x(year * 12)} x2={x(year * 12)} y1={0} y2={H} />
        </svg>
        <span className="fin__dot" style={{ left: `${(year / years) * 100}%`, top: `${(y(mid[year * 12]) / H) * 100}%` }} />
      </div>
      <div className="spread meta">
        <span>Aujourd’hui</span>
        <span>{years} ans</span>
      </div>
    </figure>
  )
}
