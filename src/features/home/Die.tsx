import type { CSSProperties } from 'react'

/** Where the pips sit on each face, on a 3 by 3 grid numbered 0 to 8. */
const SPOTS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

/** How far to turn the cube so that a face points at you. Opposite faces add up to seven. */
const TURNS: Record<number, [x: number, y: number]> = {
  1: [0, 0],
  2: [-90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [90, 0],
  6: [0, 180],
}

function Pips({ spots }: { spots: number[] }) {
  return (
    <svg viewBox="0 0 30 30" className="size-full">
      {spots.map((spot) => (
        <circle key={spot} cx={7.5 + (spot % 3) * 7.5} cy={7.5 + Math.floor(spot / 3) * 7.5} r="2.6" />
      ))}
    </svg>
  )
}

/** One side of a die, lying on the table. */
export const FlatDie = ({ value, dark, size }: { value: number; dark?: boolean; size: number }) => (
  <span className="flat-die" data-dark={dark} style={{ width: size, height: size }}>
    <Pips spots={SPOTS[value]!} />
  </span>
)

/** A cube with real sides. Each roll adds a full turn, so it tumbles even when the number repeats. */
export function Die({ value, rolls }: { value: number; rolls: number }) {
  const [x, y] = TURNS[value]!
  return (
    <span aria-hidden className="die">
      <span
        className="die-cube"
        style={{ '--x': `${x + rolls * 360}deg`, '--y': `${y + rolls * 360}deg` } as CSSProperties}
      >
        {Object.entries(SPOTS).map(([face, pips]) => (
          <span key={face} data-face={face} className="die-face">
            <Pips spots={pips} />
          </span>
        ))}
      </span>
    </span>
  )
}
