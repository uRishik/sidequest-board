import { useState, type CSSProperties } from 'react'
import { Button } from '@/components/Button'
import type { Color } from '@/data/types'
import { Face } from '@/features/cast/Face'
import { TEAM, type Mood } from '@/features/cast/moods'
import type { WaysIn } from './Home'

/** Who is standing at the end of the page, left to right. The middle ones stand in front. */
const CROWD: { color: Color; mood: Mood; size: number }[] = [
  { color: 'teal', mood: 'awake', size: 0.78 },
  { color: 'red', mood: 'unsure', size: 0.9 },
  { color: 'green', mood: 'surprised', size: 0.84 },
  { color: 'blue', mood: 'awake', size: 1.12 },
  { color: 'yellow', mood: 'unsure', size: 1 },
  { color: 'plum', mood: 'awake', size: 0.86 },
  { color: 'orange', mood: 'surprised', size: 0.94 },
  { color: 'pink', mood: 'unsure', size: 0.8 },
]

/** The last word, and one more way in. Reach for the button and the whole crowd cheers up. */
export function Finish({ played, ready, onDeal, onReturn }: Pick<WaysIn, 'played' | 'ready' | 'onDeal' | 'onReturn'>) {
  const [hoping, setHoping] = useState(false)
  return (
    <section aria-labelledby="finish-title" data-paper="ink" className="finish">
      <div className="home-width relative z-10 text-center">
        <h2 id="finish-title" className="poster-type text-display mx-auto max-w-[12ch]">
          Everyone is waiting for you
        </h2>
        <Button
          variant="primary"
          className="mt-9 h-14 px-8 text-lg"
          disabled={!played && !ready}
          onPointerEnter={() => setHoping(true)}
          onPointerLeave={() => setHoping(false)}
          onFocus={() => setHoping(true)}
          onBlur={() => setHoping(false)}
          onClick={(event) => (played ? onReturn() : onDeal(event.currentTarget))}
        >
          {played ? 'Take me back' : 'Deal me in'}
        </Button>
      </div>
      <div aria-hidden className="crowd">
        {CROWD.map(({ color, mood, size }, n) => (
          <div key={color} style={{ '--size': size, '--n': n } as CSSProperties}>
            <Face mood={hoping ? (n % 3 ? 'pleased' : 'starry') : mood} look={TEAM[color]} />
          </div>
        ))}
      </div>
    </section>
  )
}
