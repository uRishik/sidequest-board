export interface Space {
  x: number
  y: number
  /** Which way the space faces, in degrees. */
  turn: number
}

const PITCH = 70
const BEND = 82
const BEND_LENGTH = Math.PI * BEND

/** The S of the logo as a track: three straights joined by two bends, from bottom left to top right. */
const STRAIGHTS = [
  { x: 112, y: 446, length: 556, way: 1 },
  { x: 668, y: 446 - 2 * BEND, length: 500, way: -1 },
  { x: 168, y: 446 - 4 * BEND, length: 540, way: 1 },
]

/** The point this far along the track. */
function along(distance: number): Space {
  let left = distance
  for (const [i, { x, y, length, way }] of STRAIGHTS.entries()) {
    if (left <= length || i === STRAIGHTS.length - 1) return { x: x + way * left, y, turn: 0 }
    left -= length
    if (left <= BEND_LENGTH) {
      const angle = left / BEND
      return { x: x + way * (length + BEND * Math.sin(angle)), y: y - BEND + BEND * Math.cos(angle), turn: (-way * angle * 180) / Math.PI }
    }
    left -= BEND_LENGTH
  }
  throw new Error('unreachable')
}

const LENGTH = STRAIGHTS.reduce((sum, s) => sum + s.length, 2 * BEND_LENGTH)

/** Evenly spaced, each a touch crooked, as if laid out by hand. */
export const SPACES: Space[] = Array.from({ length: Math.floor(LENGTH / PITCH) + 1 }, (_, i) => {
  const spot = along(i * PITCH)
  return { ...spot, turn: spot.turn + ((i * 37) % 7) - 3 }
})
export const FINISH = SPACES.length - 1
