import { useEffect } from 'react'
import { prefersStill } from '@/lib/motion'

const BLINK_EVERY = 3200
const within = (distance: number, reach: number) => Math.max(-1, Math.min(1, distance / reach)).toFixed(2)

/**
 * Everyone on the page looks at the pointer, and blinks now and then while it
 * moves. Writes CSS variables directly, so watching never re-renders React.
 * A face inside [data-looking] has something better to look at.
 */
export function useGaze() {
  useEffect(() => {
    if (prefersStill()) return
    let frame = 0
    let at = { x: 0, y: 0 }
    let blinked = performance.now()

    const look = () => {
      frame = 0
      // Read every box before writing anything, so the page is laid out once.
      const faces = [...document.querySelectorAll<SVGSVGElement>('.face')]
        .filter((face) => !face.closest('[data-looking]'))
        .map((face) => ({ face, box: face.getBoundingClientRect() }))
        .filter(({ box }) => box.bottom > 0 && box.top < innerHeight)
      const blink = performance.now() - blinked > BLINK_EVERY
      if (blink) blinked = performance.now()
      for (const [n, { face, box }] of faces.entries()) {
        face.style.setProperty('--look-x', within(at.x - box.left - box.width / 2, 260))
        face.style.setProperty('--look-y', within(at.y - box.top - box.height * 0.36, 220))
        if (!blink) continue
        for (const eye of face.querySelectorAll('.eye')) {
          eye.animate([{ transform: 'none' }, { transform: 'scaleY(0.06)' }, { transform: 'none' }], {
            duration: 190,
            delay: n * 45,
          })
        }
      }
    }
    const onMove = (event: PointerEvent) => {
      at = { x: event.clientX, y: event.clientY }
      frame ||= requestAnimationFrame(look)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      cancelAnimationFrame(frame)
    }
  }, [])
}
