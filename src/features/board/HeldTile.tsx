import { useEffect, useRef, type ReactNode } from 'react'

const MAX_TILT = 9

/**
 * The tile under the pointer while dragging. It swings into the direction of
 * travel and settles level when the hand stops, like a card held by its edge.
 * Writes a CSS variable directly so a drag never re-renders React.
 */
export function HeldTile({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0
    let lastX: number | null = null
    let travel = 0
    let tilt = 0
    let speed = 0

    const track = (event: PointerEvent | TouchEvent) => {
      const x = 'touches' in event ? event.touches[0]?.clientX : event.clientX
      if (x === undefined) return
      if (lastX !== null) travel += x - lastX
      lastX = x
    }

    const swing = () => {
      const target = Math.max(-MAX_TILT, Math.min(MAX_TILT, travel * 0.9))
      travel *= 0.8
      speed = (speed + (target - tilt) * 0.12) * 0.76 // spring, then damping
      tilt += speed
      ref.current?.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`)
      frame = requestAnimationFrame(swing)
    }

    window.addEventListener('pointermove', track)
    window.addEventListener('touchmove', track, { passive: true })
    frame = requestAnimationFrame(swing)
    return () => {
      window.removeEventListener('pointermove', track)
      window.removeEventListener('touchmove', track)
      cancelAnimationFrame(frame)
    }
  }, [])

  return <div ref={ref} className="tile tile-held">{children}</div>
}
