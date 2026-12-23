import type { Color } from '@/data/types'
import { Face } from './Face'
import { TEAM, type Mood } from './moods'

/** The face that goes with a teammate's color. */
export function Portrait({ color, mood }: { color: Color; mood: Mood }) {
  return (
    <span aria-hidden data-tone={color} className="portrait">
      <Face mood={mood} look={TEAM[color]} />
    </span>
  )
}
