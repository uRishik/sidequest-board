import { useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { addDays } from 'date-fns'
import { Moon, Sun } from 'lucide-react'
import { COLORS } from '@/data/types'
import { DueBadge } from '@/features/task/DueBadge'
import { toDateValue } from '@/lib/dates'
import { useToday } from '@/lib/useToday'
import { FlatDie } from './Die'
import { Pawn } from './Pawn'

interface InTheBoxProps {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

/** The features, laid out like the parts of a board game before the first round. */
export function InTheBox({ theme, onToggleTheme }: InTheBoxProps) {
  return (
    <section id="box" aria-labelledby="box-title" className="ground-cobalt">
      <div className="home-width py-24 lg:py-32">
        <h2 id="box-title" className="home-title">In the box</h2>
        <div className="mt-12 grid gap-x-16 gap-y-16 md:grid-cols-2 md:gap-y-20 lg:grid-cols-6 lg:mt-16 lg:gap-y-24">
          <Part wide title="Eight player colors" text="Add your team and give everyone a color. A task can belong to one of them or to all of them.">
            <svg viewBox="0 0 480 72" aria-hidden className="bright w-full overflow-visible">
              {COLORS.map((tone, i) => <g key={tone} transform={`translate(${24 + i * 59} 62)`}><g className="pawn-hop"><Pawn tone={tone} /></g></g>)}
            </svg>
          </Part>
          <Part title="Three priority dice" text="One pip can wait and three cannot. Normal stays off the card, so the loud ones stand out.">
            <div aria-hidden className="flex items-end gap-4">
              <FlatDie value={1} size={60} /><FlatDie value={2} size={76} /><FlatDie value={3} size={96} dark />
            </div>
          </Part>
          <Part title="Dates that speak up" text="Quiet when there is time, yellow on the day, red when it is late.">
            <Dates />
          </Part>
          <Part wide title="Take-backs" text="Deleting is never final. Undo brings a task back with its comments, its people and its history.">
            <TakeBack />
          </Part>
          <Part wide title="Every move without a mouse" text="Arrow keys walk the board. Hold Shift and the task comes along. Press ? on the board for the rest.">
            <div aria-hidden className="flex items-end gap-2.5">
              <kbd className="key w-24 !justify-start sm:w-36">Shift</kbd>
              <span className="grid grid-cols-3 gap-1.5"><kbd className="key col-start-2">↑</kbd><kbd className="key col-start-1">←</kbd><kbd className="key">↓</kbd><kbd className="key">→</kbd></span>
            </div>
          </Part>
          <Part title="Day and night" text="Both sides of the board are painted. Turn it over.">
            <button type="button" onClick={onToggleTheme} className="flip" data-side={theme}>
              <span aria-hidden className="flip-coin">{theme === 'dark' ? <Moon size={44} strokeWidth={2.2} /> : <Sun size={44} strokeWidth={2.2} />}</span>
              <span className="font-semibold">{theme === 'dark' ? 'Switch to day' : 'Switch to night'}</span>
            </button>
          </Part>
        </div>
      </div>
    </section>
  )
}

function Part({ title, text, wide, children }: { title: string; text: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={clsx('flex min-w-0 flex-col', wide ? 'lg:col-span-4' : 'lg:col-span-2')}>
      <div className="part flex items-end md:min-h-32">{children}</div>
      <h3 className="mt-7 text-xl font-bold">{title}</h3>
      <p className="mt-1.5 max-w-[44ch] text-md text-ink-2">{text}</p>
    </div>
  )
}

const DATES = [9, 2, 0, -2]

/** The real badges, on real dates, stepping up as they get louder. */
function Dates() {
  const today = useToday()
  return (
    <ul aria-hidden className="flex flex-col items-start gap-1.5 [zoom:1.3]">
      {DATES.map((days, i) => (
        <li key={days} className="tile origin-left px-2 py-1" style={{ marginLeft: i * 22 }}>
          <DueBadge task={{ status: 'todo', due_date: toDateValue(addDays(today, days)) }} />
        </li>
      ))}
    </ul>
  )
}

/** Delete it, bring it back. */
function TakeBack() {
  const [gone, setGone] = useState(false)
  return (
    <div className="flex w-full max-w-[520px] flex-wrap items-center gap-x-6 gap-y-3">
      <div aria-hidden className="slot h-20 w-72 max-w-full">
        <div className="tile take-back flex h-full items-center px-5 text-lg font-medium" data-gone={gone}>Record footsteps</div>
      </div>
      <button type="button" onClick={() => setGone(!gone)} className="btn-primary h-11 min-w-28 rounded-[10px] px-5 text-md font-semibold">{gone ? 'Undo' : 'Delete it'}</button>
    </div>
  )
}
