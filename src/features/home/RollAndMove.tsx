import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Color } from '@/data/types'
import { confetti } from '@/lib/confetti'
import { prefersStill } from '@/lib/motion'
import { Die } from './Die'
import { Pawn } from './Pawn'
import { FINISH, SPACES, type Space } from './route'

const TONES: (Color | null)[] = ['blue', null, 'pink', null, 'teal', null, 'orange', null, 'plum', null, 'green', null]
const OTHERS: { at: number; tone: Color }[] = [{ at: 9, tone: 'pink' }, { at: 15, tone: 'teal' }, { at: 24, tone: 'plum' }]

const NUMBERS = ['', 'One space.', 'Two spaces.', 'Three spaces.', 'Four spaces.', 'Five spaces.', 'Six spaces.']
const HOP = 230
const place = ({ x, y }: Space, lift = 0) => `translate(${x}px, ${y - lift}px)`

/** The track on the first screen. Roll the die and your pawn walks that many spaces. */
export function RollAndMove() {
  const pawn = useRef<SVGGElement>(null)
  const [at, setAt] = useState(0)
  const [die, setDie] = useState({ value: 5, rolls: 0 })
  const [said, setSaid] = useState('')
  const [moving, setMoving] = useState(false)

  const walk = useCallback(async (from: number, to: number, delay: number) => {
    setAt(to)
    if (prefersStill()) return
    const way = SPACES.slice(from, to + 1)
    const frames = way.flatMap((space, i) => {
      const next = way[i + 1]
      if (!next) return [{ transform: place(space) }]
      const top = { ...space, x: (space.x + next.x) / 2, y: Math.min(space.y, next.y) }
      return [{ transform: place(space), easing: 'ease-out' }, { transform: place(top, 30), easing: 'ease-in' }]
    })
    await pawn.current?.animate(frames, { duration: HOP * (way.length - 1), delay, fill: 'backwards' }).finished.catch(() => {})
  }, [])

  // The first three spaces are on the house, to show what the pawn is for.
  useEffect(() => {
    const timer = setTimeout(() => void walk(0, 3, 0), 1500)
    return () => clearTimeout(timer)
  }, [walk])

  async function roll() {
    if (moving) return
    const value = 1 + Math.floor(Math.random() * 6)
    const from = at === FINISH ? 0 : at
    const to = Math.min(from + value, FINISH)
    setMoving(true)
    setDie({ value, rolls: die.rolls + 1 })
    setSaid('')
    await walk(from, to, 850)
    setSaid(to === FINISH ? 'You made it!' : NUMBERS[value]!)
    if (to === FINISH) confetti(pawn.current)
    setMoving(false)
  }

  return (
    <div className="roll-and-move bright lg:relative">
      {/* Above the track on small screens, under the die where there is room beside it. */}
      <output className="block h-6 text-center text-base text-ink-2 lg:absolute lg:top-[calc(45%+var(--size)+62px)] lg:left-[-5%] lg:w-[calc(var(--size)+20px)] lg:whitespace-nowrap">{said}</output>
      <svg viewBox="0 0 800 520" aria-hidden className="block w-full overflow-visible">
        {SPACES.map((space, n) => {
          const tone = TONES[n % TONES.length] ?? undefined
          return (
            <g key={n} transform={`translate(${space.x} ${space.y})`}>
              <g data-tone={tone} className="space" style={{ '--n': n } as CSSProperties}>
                <rect x="-30" y="-24" width="60" height="48" rx="11" transform={`translate(0 8) rotate(${space.turn})`} className="space-side" />
                <rect x="-30" y="-24" width="60" height="48" rx="11" transform={`rotate(${space.turn})`} className="space-face" />
                {n === FINISH && <path d="m0-15 4.4 9.3 10.1 1.3-7.4 7 1.9 10.1L0 7.8l-9 4.9 1.9-10.1-7.4-7 10.1-1.3z" fill="#ffc933" />}
              </g>
            </g>
          )
        })}
        {OTHERS.map(({ at: spot, tone }) => (
          <g key={tone} transform={`translate(${SPACES[spot]!.x} ${SPACES[spot]!.y})`}><Pawn tone={tone} className="pawn-in" /></g>
        ))}
        <g ref={pawn} style={{ transform: place(SPACES[at]!) }}><Pawn tone="blue" className="pawn-in" /></g>
      </svg>
      <div className="absolute top-7 right-3 z-20 md:right-14 lg:top-[45%] lg:left-[-5%] lg:right-auto">
        <button type="button" onClick={() => void roll()} aria-disabled={moving} className="die-button flex flex-col items-center rounded-2xl text-base font-semibold">
          <Die {...die} />
          Roll the die
        </button>
      </div>
    </div>
  )
}
