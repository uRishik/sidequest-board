import { Button } from '@/components/Button'
import type { Color } from '@/data/types'
import type { WaysIn } from './Home'
import { Pawn } from './Pawn'

/** Who is standing at the end of the page, left to right, with the nearest one last. */
const CROWD: { tone: Color; x: number; y: number; size: number }[] = [
  { tone: 'teal', x: 80, y: 186, size: 1.9 },
  { tone: 'orange', x: 262, y: 176, size: 1.7 },
  { tone: 'pink', x: 432, y: 190, size: 2.1 },
  { tone: 'green', x: 768, y: 190, size: 2.1 },
  { tone: 'plum', x: 938, y: 176, size: 1.7 },
  { tone: 'red', x: 1120, y: 186, size: 1.9 },
  { tone: 'blue', x: 600, y: 214, size: 2.9 },
]

/** The last word, and one more way in. */
export function Finish({ ready, onDeal, onReturn }: Pick<WaysIn, 'ready' | 'onDeal' | 'onReturn'>) {
  return (
    <section aria-labelledby="finish-title" className="ground-night overflow-hidden">
      <div className="home-width pt-24 text-center lg:pt-36">
        <h2 id="finish-title" className="home-title">Everyone is waiting for you</h2>
        <Button variant="primary" className="mt-9 h-13 px-7 text-md" disabled={!ready} onClick={(event) => (onReturn ?? onDeal)(event.currentTarget)}>
          {onReturn ? 'Take me back' : 'Deal me in'}
        </Button>
        <svg viewBox="0 0 1200 215" aria-hidden className="crowd bright">
          {CROWD.map(({ tone, x, y, size }) => (
            <g key={tone} transform={`translate(${x} ${y}) scale(${size})`}><g className="crowd-pawn"><Pawn tone={tone} /></g></g>
          ))}
        </svg>
      </div>
    </section>
  )
}
