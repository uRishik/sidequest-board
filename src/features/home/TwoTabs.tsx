import { useState, type CSSProperties } from 'react'
import { StatusGlyph } from '@/components/glyphs'
import { STATUS_NAMES, type Status } from '@/data/types'
import { Face } from '@/features/cast/Face'
import { STATUS_PAPER, type Look } from '@/features/cast/moods'

const FACTS = [
  { title: 'Private to you', text: 'Nobody else can see or change your tasks. The database itself refuses, whatever the page asks for.' },
  { title: 'Nothing to sign up for', text: 'Your board is made when you arrive and is still there when you come back in this browser.' },
  { title: 'Fine on a bad connection', text: 'Changes made offline wait their turn, then go out in the order you made them.' },
]

const COLUMNS: Status[] = ['todo', 'in_progress', 'done']

const WATCHERS: { name: string; look: Look }[] = [
  { name: 'mine', look: { near: 'pink', far: 'cobalt', hair: 'tomato', accent: 'green', iris: 'cobalt', shirt: 'white' } },
  { name: 'other', look: { near: 'yellow', far: 'tomato', hair: 'green', accent: 'cobalt', iris: 'tomato', shirt: 'white' } },
]

/** Two windows on one board, and someone behind each: move a tile in the first and the second follows. */
export function TwoTabs() {
  const [spot, setSpot] = useState(0)

  return (
    <section id="tabs" aria-labelledby="tabs-title" className="tabs">
      <div className="home-width py-24 lg:py-32">
        <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
          <div>
            <h2 id="tabs-title" className="poster-type text-display">Two tabs, one board</h2>
            <p className="mt-6 max-w-[36ch] text-xl font-medium text-ink-2 max-lg:text-lg">Open your board twice and move something. The other tab follows in about half a second.</p>
            <button type="button" onClick={() => setSpot((spot + 1) % COLUMNS.length)} className="btn-primary btn-ink mt-8 h-14 rounded-[10px] px-7 text-lg font-semibold">Move the red task</button>
          </div>
          <div aria-hidden data-looking className="tabs-scene" style={{ '--step': spot } as CSSProperties}>
            {WATCHERS.map(({ name, look }) => (
              <div key={name} className={`watched watched-${name}`}>
                <Face mood={spot === 2 ? 'pleased' : 'awake'} look={look} />
                <div className="window">
                  {COLUMNS.map((status) => (
                    <div key={status} className="window-column">
                      <span data-paper={STATUS_PAPER[status]} className="column-top"><StatusGlyph status={status} size={14} /> <span className="max-sm:hidden">{STATUS_NAMES[status]}</span></span>
                      <i /><i />
                    </div>
                  ))}
                  <b className="window-tile" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <ul className="mt-20 grid gap-x-12 gap-y-10 md:grid-cols-3 lg:mt-28">
          {FACTS.map(({ title, text }) => (
            <li key={title}>
              <h3 className="poster-type text-xl">{title}</h3>
              <p className="mt-2 max-w-[40ch] text-md font-medium text-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
