import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { move } from './layout'

/** Distance au bord de l'écran à partir de laquelle la page défile pendant un glissement. */
const EDGE = { top: 80, bottom: 120 }

/**
 * Glisser un bloc par sa poignée. Les écouteurs sont posés sur la fenêtre : le bloc change de place
 * dans la page pendant le geste, ce qui ferait perdre la capture du pointeur.
 */
export function useDragOrder(order: string[], onDrop: (order: string[]) => void, hidden: string[] = []) {
  const [drag, setDrag] = useState<{ id: string; order: string[] }>()
  const stop = useRef<() => void>(undefined)
  useEffect(() => () => stop.current?.(), [])

  const start = (id: string, e: ReactPointerEvent) => {
    if (!e.isPrimary || e.button > 0 || stop.current) return
    e.preventDefault()
    const pointer = e.pointerId
    let { clientX: x, clientY: y } = e
    let current = order
    let frame = 0
    setDrag({ id, order })

    const place = (to: number) => {
      const next = move(current, id, to)
      if (next.join() === current.join()) return
      current = next
      setDrag({ id, order: next })
    }
    const follow = () => {
      const grid = document.querySelector('.home-grid')?.getBoundingClientRect()
      if (grid && y < grid.top) return place(0)
      if (grid && y > grid.bottom) return place(current.length)
      const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('.home-block')
      const to = current.indexOf(target?.dataset.id ?? '')
      const from = current.indexOf(id)
      const self = document.querySelector(`.home-block[data-id="${id}"]`)?.getBoundingClientRect()
      if (!target || !self || to < 0 || to === from) return
      // On n'échange qu'une fois le milieu du bloc atteint : sinon les deux blocs se renvoient la place.
      const r = target.getBoundingClientRect()
      const beside = Math.abs(r.top - self.top) < r.height / 2 && Math.abs(r.left - self.left) > r.width / 2
      const [at, middle] = beside ? [x, r.left + r.width / 2] : [y, r.top + r.height / 2]
      if (to > from ? at >= middle : at <= middle) place(to)
    }
    const tick = () => {
      const by = y < EDGE.top ? y - EDGE.top : y > window.innerHeight - EDGE.bottom ? y - (window.innerHeight - EDGE.bottom) : 0
      if (by) {
        window.scrollBy(0, by / 6)
        follow()
      }
      frame = requestAnimationFrame(tick)
    }
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return
      ;({ clientX: x, clientY: y } = ev)
      follow()
    }
    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return
      stop.current?.()
      setDrag(undefined)
      if (current !== order) onDrop(current)
    }
    stop.current = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      stop.current = undefined
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    frame = requestAnimationFrame(tick)
  }

  const onKey = (id: string, e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!step) return
    e.preventDefault()
    const shown = order.filter((o) => !hidden.includes(o))
    const neighbour = shown[shown.indexOf(id) + step]
    if (!neighbour) return
    const handle = e.currentTarget
    onDrop(move(order, id, order.indexOf(neighbour)))
    requestAnimationFrame(() => handle.focus())
  }

  return {
    order: drag?.order ?? order,
    dragging: drag?.id,
    handleProps: (id: string) => ({
      onPointerDown: (e: ReactPointerEvent) => start(id, e),
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => onKey(id, e),
    }),
  }
}
