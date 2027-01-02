import { useState } from 'react'
import { Sheet } from '../../shared/ui'
import type { Objective } from './logic'

/** Amorce de film : le compte à rebours avance, puis le clap, puis « Fin ». */
export function Leader({ ratio, finished }: { ratio: number; finished?: boolean }) {
  return (
    <svg className="vision__leader" viewBox="0 0 64 64" aria-hidden="true">
      {finished ? (
        <>
          <rect width="64" height="64" rx="6" fill="var(--vision-boss-bg)" stroke="var(--vision-gold)" strokeWidth="2" />
          <text x="32" y="40" textAnchor="middle" fontStyle="italic" fontSize="24" fill="var(--vision-boss-film)">
            Fin
          </text>
        </>
      ) : ratio >= 1 ? (
        <>
          <rect x="6" y="28" width="52" height="30" rx="3" fill="var(--vision-boss-film)" />
          <path d="M14 40h36M14 48h24" stroke="var(--vision-boss-bg)" strokeWidth="2" />
          <path d="M6 20h52v9H6z" fill="var(--vision-gold)" />
          <g className="vision__clap">
            <path d="M6 10h52v9H6z" fill="var(--vision-boss-film)" />
            <path d="M20 10l-8 9M36 10l-8 9M52 10l-8 9" stroke="var(--vision-boss-bg)" strokeWidth="5" />
          </g>
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="31" fill="var(--vision-boss-leader)" />
          <circle cx="32" cy="32" r="25" fill="none" stroke="var(--vision-boss-film)" strokeWidth="2" />
          <path d="M0 32h64M32 0v64" stroke="var(--vision-boss-bg)" />
          <text x="32" y="43" textAnchor="middle" fontWeight="800" fontSize="32" fill="var(--vision-boss-bg)">
            {Math.max(1, Math.ceil((1 - ratio) * 5))}
          </text>
        </>
      )}
    </svg>
  )
}

/** La scène finale d'un objectif, en « boss final » : sa vie baisse à mesure qu'on avance. */
export function Boss({ o, ratio, disabled, onFinish }: { o: Objective; ratio: number; disabled: boolean; onFinish: () => void }) {
  const [playing, setPlaying] = useState(false)
  const scene = o.boss || o.name
  const life = Math.round((1 - ratio) * 100)
  return (
    <div className="vision__boss">
      <Leader ratio={ratio} finished={o.finished} />
      <div>
        <p className="vision__boss-title">{o.finished ? 'C’est dans la boîte 🎬' : 'Scène finale'}</p>
        <p>{scene}</p>
        {!o.finished &&
          (ratio >= 1 ? (
            <button type="button" className="vision__action" disabled={disabled} onClick={() => setPlaying(true)}>
              Action ! · +100
            </button>
          ) : (
            <div className="vision__life" role="progressbar" aria-label="Vie du boss" aria-valuenow={life} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ width: `${life}%` }} />
            </div>
          ))}
        {o.reward && <p>🎁 {o.reward}</p>}
      </div>
      {playing && (
        <Sheet open onClose={() => setPlaying(false)} title="Scène finale">
          <div className="vision__finale">
            <Leader ratio={1} />
            <p className="vision__boss-title">{scene}</p>
            <button
              type="button"
              className="vision__action"
              onClick={() => {
                setPlaying(false)
                onFinish()
              }}
            >
              C’est dans la boîte 🎬
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
