import { COLORS } from '@/data/types'
import { prefersStill } from './motion'

const PIECES = 26

/** Throws a handful of small pieces up from an element. They clear themselves away. */
export function confetti(from: Element | null | undefined): void {
  if (!from || prefersStill()) return
  const { left, top, width } = from.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'confetti bright'
  layer.ariaHidden = 'true'

  const flights = Array.from({ length: PIECES }, (_, i) => {
    const piece = document.createElement('i')
    piece.dataset.tone = COLORS[i % COLORS.length]
    piece.style.left = `${left + (width * (i + 0.5)) / PIECES}px`
    piece.style.top = `${top + 8}px`
    layer.append(piece)
    const drift = (i / (PIECES - 1) - 0.5) * 260 + (Math.random() - 0.5) * 60
    const height = 70 + Math.random() * 110
    const turn = (Math.random() - 0.5) * 900
    return { piece, drift, height, turn }
  })
  document.body.append(layer)

  const landings = flights.map(
    ({ piece, drift, height, turn }) =>
      piece.animate(
        [
          { transform: 'none', opacity: 1, easing: 'cubic-bezier(0.1, 0.8, 0.4, 1)' },
          {
            transform: `translate(${drift * 0.7}px, ${-height}px) rotate(${turn * 0.5}deg)`,
            opacity: 1,
            offset: 0.4,
            easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
          },
          { transform: `translate(${drift}px, ${120 - height * 0.2}px) rotate(${turn}deg)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 350, fill: 'forwards' },
      ).finished,
  )
  void Promise.allSettled(landings).then(() => layer.remove())
}
