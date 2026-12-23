import { useState, type CSSProperties, type ReactNode } from 'react'
import clsx from 'clsx'
import { addDays } from 'date-fns'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { COLORS, STATUSES, type Color, type SampleBoard } from '@/data/types'
import { TaskCard } from '@/features/board/TaskCard'
import { Face } from '@/features/cast/Face'
import { STATUS_PAPER, TEAM, type Mood, type Paper } from '@/features/cast/moods'
import { DueBadge } from '@/features/task/DueBadge'
import { toDateValue } from '@/lib/dates'
import { useToday } from '@/lib/useToday'
import { FlatDie } from './Die'

interface PostersProps {
  sample: SampleBoard
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

/** The features as a wall of posters, pasted edge to edge. Every one can be played with. */
export function Posters({ sample, theme, onToggleTheme }: PostersProps) {
  return (
    <section id="box" aria-labelledby="box-title" className="posters">
      <div data-paper="ink" className="poster poster-title">
        <h2 id="box-title" className="poster-type text-display">
          In the box
        </h2>
        <p className="mt-auto max-w-[24ch] text-lg font-medium text-ink-2">
          Everything here is on the board too. Go on, touch it.
        </p>
      </div>
      <Poster
        paper="sky"
        wide
        title="Eight player colors"
        text="Give everyone on the team a color, and get the face that goes with it. A task can belong to one of them, or to all of them."
      >
        <div className="team">
          {COLORS.map((color, n) => (
            <Player key={color} color={color} n={n} />
          ))}
        </div>
      </Poster>
      <Poster paper="tomato" title="Three priority dice" text="One pip can wait. Three cannot.">
        <div aria-hidden className="dice">
          <FlatDie value={1} size={72} />
          <FlatDie value={2} size={104} />
          <FlatDie value={3} size={176} dark />
        </div>
      </Poster>
      <Poster paper="white" title="Dates that speak up" text="Quiet when there is time, loud when there is none.">
        <Dates />
      </Poster>
      <Poster paper="yellow" title="Take-backs" text="Undo brings a task back with its comments, people and history.">
        <TakeBack sample={sample} />
      </Poster>
      <Poster
        paper="cobalt"
        title="No mouse needed"
        text="Arrow keys walk the board. Hold Shift and the task comes along."
      >
        <Arrows />
      </Poster>
      <Poster paper="pink" title="Day and night" text="Both sides of the board are painted. Turn it over.">
        <button
          type="button"
          onClick={onToggleTheme}
          className="night-switch"
          aria-label={theme === 'dark' ? 'Switch to day' : 'Switch to night'}
        >
          <Face
            mood={theme === 'dark' ? 'asleep' : 'awake'}
            look={{
              near: 'yellow',
              far: 'cobalt',
              hair: 'tomato',
              hairdo: 'long',
              accent: 'green',
              iris: 'cobalt',
              shirt: 'white',
            }}
          />
        </button>
      </Poster>
    </section>
  )
}

function Poster({
  paper,
  title,
  text,
  wide,
  children,
}: {
  paper: Paper
  title: string
  text: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div data-paper={paper} className={clsx('poster', wide && 'poster-wide')}>
      <div className="poster-art">{children}</div>
      <h3 className="poster-type text-xl">{title}</h3>
      <p className="mt-2 max-w-[36ch] text-md font-medium text-ink-2">{text}</p>
    </div>
  )
}

const IDLE: Mood[] = ['awake', 'asleep', 'unsure', 'pleased', 'surprised', 'asleep', 'awake', 'unsure']
const POKED: Mood[] = ['pleased', 'surprised', 'starry', 'surprised', 'pleased', 'starry', 'unsure', 'pleased']

/** One of the team. Touch them and they change their mind. */
function Player({ color, n }: { color: Color; n: number }) {
  const [poked, setPoked] = useState(false)
  return (
    <div className="player" onPointerEnter={() => setPoked(!poked)}>
      <Face mood={(poked ? POKED : IDLE)[n]!} look={TEAM[color]} />
    </div>
  )
}

const DATES = [9, 2, 0, -2]

/** The real badges, on real dates, stepping up as they get louder. */
function Dates() {
  const today = useToday()
  return (
    <ul aria-hidden className="dates">
      {DATES.map((days) => (
        <li key={days} className="tile">
          <DueBadge task={{ status: 'todo', due_date: toDateValue(addDays(today, days)) }} />
        </li>
      ))}
    </ul>
  )
}

/** Delete it, bring it back. Somebody minds. */
function TakeBack({ sample }: { sample: SampleBoard }) {
  const [gone, setGone] = useState(false)
  const task = sample.tasks.find((t) => t.title.startsWith('Boss fight'))!
  return (
    <div className="scene take-back">
      <Face
        mood={gone ? 'surprised' : 'pleased'}
        look={{
          near: 'sky',
          far: 'yellow',
          hair: 'tomato',
          hairdo: 'curls',
          accent: 'pink',
          iris: 'cobalt',
          shirt: 'white',
        }}
      />
      <div aria-hidden className="slot">
        <div className="tile" data-gone={gone}>
          <TaskCard
            task={{ ...task, commentCount: 0, created_at: '', updated_at: '' }}
            members={sample.members}
            labels={sample.labels}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setGone(!gone)}
        className="btn-primary btn-ink h-12 min-w-30 rounded-[10px] px-5 text-md font-semibold"
      >
        {gone ? 'Undo' : 'Delete it'}
      </button>
    </div>
  )
}

const KEYS = [
  { name: 'left', icon: ArrowLeft, x: -1, y: 0 },
  { name: 'up', icon: ArrowUp, x: 0, y: -1 },
  { name: 'down', icon: ArrowDown, x: 0, y: 1 },
  { name: 'right', icon: ArrowRight, x: 1, y: 0 },
]
const bounded = (value: number, max: number) => Math.max(0, Math.min(max, value))

/** The board from above, four columns by three rows, with one tile to walk around. */
function Arrows() {
  const [at, setAt] = useState({ x: 1, y: 1 })
  return (
    <div className="scene arrows">
      <div aria-hidden className="walk">
        {STATUSES.map((status) => (
          <div key={status} data-paper={STATUS_PAPER[status]}>
            <i />
            <i />
            <i />
          </div>
        ))}
        <b style={{ '--x': at.x, '--y': at.y } as CSSProperties} />
      </div>
      <div className="keys">
        {KEYS.map(({ name, icon: Icon, x, y }) => (
          <button
            key={name}
            type="button"
            aria-label={`Move the tile ${name}`}
            onClick={() => setAt({ x: bounded(at.x + x, 3), y: bounded(at.y + y, 2) })}
            className="key"
          >
            <Icon size={20} strokeWidth={2.75} />
          </button>
        ))}
      </div>
    </div>
  )
}
