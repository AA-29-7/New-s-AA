import { useState } from 'react'
import { ProgressBar, Sheet } from '../../shared/ui'
import { Leader } from './Boss'
import type { LinkView, Option } from './links'
import { progress, type Objective } from './logic'
import { ObjectiveCard } from './ObjectiveCard'
import type { VisionStore } from './store'

/** Un objectif en « Petit » : l'essentiel, et la carte entière au toucher. */
export function SmallCard(props: { o: Objective; store: VisionStore; linked?: LinkView; linking?: boolean; options: Option[] }) {
  const { o, linked, linking } = props
  const [open, setOpen] = useState(false)
  const { ratio } = progress(o, linked)
  return (
    <>
      <button type="button" className="card vision__small" onClick={() => setOpen(true)}>
        <span className="vision__name">{o.name}</span>
        {!linking && (
          <>
            <ProgressBar value={ratio} />
            <span className="vision__small-boss">
              <Leader ratio={ratio} finished={o.finished} />
              <span className="meta">{o.finished ? 'Dans la boîte' : ratio >= 1 ? 'Action !' : `Boss ${Math.round((1 - ratio) * 100)} %`}</span>
            </span>
          </>
        )}
      </button>
      {open && (
        <Sheet open onClose={() => setOpen(false)} title="Objectif">
          <ObjectiveCard {...props} />
        </Sheet>
      )}
    </>
  )
}
