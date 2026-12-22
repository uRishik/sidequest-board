import { useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { addDays } from 'date-fns'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { COLORS, type Color } from '@/data/types'
import { Face } from '@/features/cast/Face'
import { TEAM, type Mood, type Paper } from '@/features/cast/moods'
import { DueBadge } from '@/features/task/DueBadge'
import { toDateValue } from '@/lib/dates'
import { useToday } from '@/lib/useToday'
import { FlatDie } from './Die'

interface PostersProps {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

/** The features as a wall of posters, pasted edge to edge. Every one can be played with. */
export function Posters({ theme, onToggleTheme }: PostersProps) {
  return (
    <section id="box" aria-labelledby="box-title" className="posters">
      <div data-paper="ink" className="poster poster-title">
        <h2 id="box-title" className="poster-type text-display">In the box</h2>
        <p className="mt-auto max-w-[24ch] text-lg font-medium text-ink-2">Everything here is on the board too. Go on, touch it.</p>
      </div>
      <Poster paper="sky" wide title="Eight player colors" text="Give everyone on the team a color. A task can belong to one of them, or to all of them.">
        <div className="team">{COLORS.map((color, n) => <Player key={color} color={color} n={n} />)}</div>
      </Poster>
      <Poster paper="tomato" title="Three priority dice" text="One pip can wait. Three cannot.">
        <div aria-hidden className="dice"><FlatDie value={1} size={72} /><FlatDie value={2} size={104} /><FlatDie value={3} size={176} dark /></div>
      </Poster>
      <Poster paper="white" title="Dates that speak up" text="Quiet when there is time, loud when there is none."><Dates /></Poster>
      <Poster paper="yellow" title="Take-backs" text="Undo brings a task back with its comments, people and history."><TakeBack /></Poster>
      <Poster paper="cobalt" title="No mouse needed" text="Arrow keys walk the board. Hold Shift and the task comes along."><Arrows /></Poster>
      <Poster paper="pink" title="Day and night" text="Both sides of the board are painted. Turn it over.">
        <button type="button" onClick={onToggleTheme} className="night-switch" aria-label={theme === 'dark' ? 'Switch to day' : 'Switch to night'}>
          <Face mood={theme === 'dark' ? 'asleep' : 'awake'} look={{ near: 'yellow', far: 'cobalt', hair: 'tomato', accent: 'green', iris: 'cobalt', shirt: 'white' }} />
        </button>
      </Poster>
    </section>
  )
}

function Poster({ paper, title, text, wide, children }: { paper: Paper; title: string; text: string; wide?: boolean; children: ReactNode }) {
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
        <li key={days} className="tile"><DueBadge task={{ status: 'todo', due_date: toDateValue(addDays(today, days)) }} /></li>
      ))}
    </ul>
  )
}

/** Delete it, bring it back. */
function TakeBack() {
  const [gone, setGone] = useState(false)
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <div aria-hidden className="slot h-22 w-full max-w-72">
        <div className="tile take-back flex h-full items-center px-5 text-lg font-semibold" data-gone={gone}>Record footsteps</div>
      </div>
      <button type="button" onClick={() => setGone(!gone)} className="btn-primary btn-ink h-12 min-w-30 rounded-[10px] px-5 text-md font-semibold">{gone ? 'Undo' : 'Delete it'}</button>
    </div>
  )
}

const KEYS = [
  { name: 'up', icon: ArrowUp, x: 0, y: -1, place: 'col-start-2' },
  { name: 'left', icon: ArrowLeft, x: -1, y: 0, place: 'col-start-1' },
  { name: 'down', icon: ArrowDown, x: 0, y: 1, place: '' },
  { name: 'right', icon: ArrowRight, x: 1, y: 0, place: '' },
]
const bounded = (value: number, max: number) => Math.max(0, Math.min(max, value))

/** Four columns and three rows, with one tile to walk around. */
function Arrows() {
  const [at, setAt] = useState({ x: 1, y: 1 })
  return (
    <div className="flex w-full flex-wrap items-end gap-5">
      <div aria-hidden className="walk">
        {Array.from({ length: 12 }, (_, i) => <i key={i} />)}
        <b style={{ transform: `translate(${at.x * 100}%, ${at.y * 100}%)` }}><span /></b>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {KEYS.map(({ name, icon: Icon, x, y, place }) => (
          <button key={name} type="button" aria-label={`Move the tile ${name}`} onClick={() => setAt({ x: bounded(at.x + x, 3), y: bounded(at.y + y, 2) })} className={clsx('key', place)}>
            <Icon size={20} strokeWidth={2.75} />
          </button>
        ))}
      </div>
    </div>
  )
}
