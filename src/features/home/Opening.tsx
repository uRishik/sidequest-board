import { useRef, useState, type CSSProperties } from 'react'
import { Button } from '@/components/Button'
import type { SampleBoard } from '@/data/types'
import { TaskCard } from '@/features/board/TaskCard'
import { Face } from '@/features/cast/Face'
import type { Ground, Look, Mood } from '@/features/cast/moods'
import { prefersStill } from '@/lib/motion'
import { Die } from './Die'
import type { WaysIn } from './Home'
import { Stage } from './Stage'

/** Titles of the tiles held in the hand, left to right. */
const HAND = [
  'Draw the winter',
  'Save file is lost',
  'Let players remap',
  'Color-blind friendly',
  'Make the double jump',
]

/** A face for each side of the die. None is on yellow, because the next scene is. */
const FACES: Record<number, { mood: Mood; paper: Ground; look: Look; says: string }> = {
  1: {
    mood: 'asleep',
    paper: 'ink',
    says: 'One. Fast asleep.',
    look: {
      near: 'pink',
      far: 'cobalt',
      hair: 'tomato',
      hairdo: 'long',
      accent: 'green',
      iris: 'green',
      shirt: 'white',
    },
  },
  2: {
    mood: 'awake',
    paper: 'tomato',
    says: 'Two. Wide awake.',
    look: {
      near: 'pink',
      far: 'cobalt',
      hair: 'yellow',
      hairdo: 'bob',
      accent: 'green',
      iris: 'cobalt',
      shirt: 'white',
    },
  },
  3: {
    mood: 'unsure',
    paper: 'pink',
    says: 'Three. Not so sure.',
    look: {
      near: 'cobalt',
      far: 'yellow',
      hair: 'tomato',
      hairdo: 'beret',
      accent: 'white',
      iris: 'tomato',
      shirt: 'green',
    },
  },
  4: {
    mood: 'surprised',
    paper: 'green',
    says: 'Four. Oh!',
    look: {
      near: 'yellow',
      far: 'pink',
      hair: 'cobalt',
      hairdo: 'curls',
      accent: 'tomato',
      iris: 'green',
      shirt: 'white',
    },
  },
  5: {
    mood: 'pleased',
    paper: 'cobalt',
    says: 'Five. Very pleased.',
    look: {
      near: 'pink',
      far: 'yellow',
      hair: 'tomato',
      hairdo: 'bun',
      accent: 'green',
      iris: 'cobalt',
      shirt: 'white',
    },
  },
  6: {
    mood: 'starry',
    paper: 'sky',
    says: 'Six. Star player.',
    look: {
      near: 'yellow',
      far: 'cobalt',
      hair: 'pink',
      hairdo: 'spikes',
      accent: 'green',
      iris: 'green',
      shirt: 'white',
    },
  },
}

/** How long the die is in the air before it lands on the head. */
const AIR = 620

/** The first screen: a face that watches you, and a die that rearranges it. */
export function Opening({ sample, played, ready, onDeal, onStartEmpty, onReturn }: WaysIn & { sample: SampleBoard }) {
  const hand = useRef<HTMLDivElement>(null)
  const roller = useRef<HTMLSpanElement>(null)
  const [die, setDie] = useState({ value: 2, rolls: 0 })
  const [shown, setShown] = useState(2)
  const [said, setSaid] = useState('')
  const { mood, paper, look } = FACES[shown]!

  async function roll() {
    // Never the same side twice, so every roll changes something.
    const value = 1 + ((die.value + Math.floor(Math.random() * 5)) % 6)
    setDie({ value, rolls: die.rolls + 1 })
    if (!prefersStill()) {
      const toss = roller.current!.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
          { transform: 'translateY(-90px)', offset: 0.45, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
          { transform: 'none' },
        ],
        { duration: AIR },
      )
      await toss.finished.catch(() => {})
      roller.current?.animate(
        [{ transform: 'none' }, { transform: 'translateY(9px) scale(1.1, 0.86)' }, { transform: 'none' }],
        { duration: 240, easing: 'ease-out' },
      )
    }
    setShown(value)
    setSaid(FACES[value]!.says)
  }

  return (
    <Stage paper={paper} className="opening">
      <div className="figure">
        <Face mood={mood} look={look} />
        <div className="on-head">
          <button type="button" onClick={() => void roll()} className="roll">
            <span ref={roller} className="block">
              <Die {...die} />
            </span>
            <span className="roll-name">Roll the die</span>
          </button>
          <output className="roll-says">{said}</output>
        </div>
        <div ref={hand} aria-hidden className="hand">
          {HAND.map((start, n) => {
            const task = sample.tasks.find((t) => t.title.startsWith(start))!
            return (
              <div key={start} className="tile" style={{ '--n': n } as CSSProperties}>
                <TaskCard
                  task={{ ...task, commentCount: 0, created_at: '', updated_at: '' }}
                  members={sample.members}
                  labels={sample.labels}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="home-width words">
        <h2 className="poster-type text-hero short:text-[52px]">Your move</h2>
        <p className="mt-6 max-w-[34ch] text-xl font-medium text-balance text-ink-2 max-lg:text-lg short:mt-3 short:text-md">
          A task board with an audience. Pick a task up, carry it across, put it down, and see how they take it.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3 max-sm:gap-2 short:mt-4">
          {played ? (
            <Button variant="primary" className="btn-ink h-14 px-7 text-lg" onClick={onReturn}>
              Open your board
            </Button>
          ) : (
            <>
              <Button
                variant="primary"
                className="btn-ink h-14 px-7 text-lg"
                disabled={!ready}
                onClick={() => onDeal(hand.current!)}
              >
                Deal a sample board
              </Button>
              <Button
                variant="ghost"
                className="h-14 px-4 text-md font-semibold !text-ink max-sm:px-0"
                disabled={!ready}
                onClick={onStartEmpty}
              >
                Start with an empty one
              </Button>
            </>
          )}
        </div>
      </div>
    </Stage>
  )
}
