import { useEffect, useRef, type ReactNode } from 'react'

const MAX_TILT = 9

/**
 * The tile under the pointer while dragging. It swings into the direction of
 * travel and settles level when the hand stops, like a card held by its edge.
 * Once let go it levels out and comes down, to land exactly on its slot.
 * Writes CSS variables directly so a drag never re-renders React.
 */
export function HeldTile({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0
    let lastX: number | null = null
    let travel = 0
    let tilt = 0
    let speed = 0
    let height = 1
    let released = false

    const release = () => {
      released = true
    }
    const track = (event: PointerEvent | TouchEvent) => {
      const x = 'touches' in event ? event.touches[0]?.clientX : event.clientX
      if (x === undefined) return
      if (lastX !== null) travel += x - lastX
      lastX = x
    }

    const swing = () => {
      if (released) {
        tilt *= 0.7
        height *= 0.7
      } else {
        const target = Math.max(-MAX_TILT, Math.min(MAX_TILT, travel * 0.9))
        travel *= 0.8
        speed = (speed + (target - tilt) * 0.12) * 0.76 // spring, then damping
        tilt += speed
      }
      ref.current?.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`)
      ref.current?.style.setProperty('--height', height.toFixed(3))
      frame = requestAnimationFrame(swing)
    }

    window.addEventListener('pointermove', track)
    window.addEventListener('touchmove', track, { passive: true })
    window.addEventListener('pointerup', release)
    window.addEventListener('touchend', release)
    frame = requestAnimationFrame(swing)
    return () => {
      window.removeEventListener('pointermove', track)
      window.removeEventListener('touchmove', track)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('touchend', release)
      cancelAnimationFrame(frame)
    }
  }, [])

  // dnd-kit measures the outer element to aim the landing. It has to stay level:
  // a tilted box measures larger and the tile would miss its slot.
  return (
    <div>
      <div ref={ref} className="tile tile-held">
        {children}
      </div>
    </div>
  )
}
