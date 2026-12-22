import { useState } from 'react'
import { StatusGlyph, STATUS_TONES } from '@/components/glyphs'
import type { Status } from '@/data/types'
import { BlankTile } from './BlankTile'

const FACTS = [
  { title: 'Private to you', text: 'Nobody else can see or change your tasks. The database itself refuses, whatever the page asks for.' },
  { title: 'Nothing to sign up for', text: 'Your board is made when you arrive and is still there when you come back in this browser.' },
  { title: 'Fine on a bad connection', text: 'Changes made offline wait their turn, then go out in the order you made them.' },
]

const TRAYS: Status[] = ['todo', 'in_progress', 'done']

/** Two windows on one board: move a tile in the first and the second follows. */
export function TwoTabs() {
  const [spot, setSpot] = useState(0)

  return (
    <section id="tabs" aria-labelledby="tabs-title" className="ground-pink overflow-x-clip">
      <div className="home-width py-24 lg:py-36">
        <div className="grid items-center gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)]">
          <div>
            <h2 id="tabs-title" className="home-title">Two tabs, one board</h2>
            <p className="mt-5 max-w-[40ch] text-lg text-ink-2">Open your board twice and move something. The other tab follows in about half a second.</p>
            <button type="button" onClick={() => setSpot((spot + 1) % TRAYS.length)} className="btn-primary btn-ink mt-8 h-12 rounded-[10px] px-5 text-md font-semibold">Move the pink task</button>
          </div>
          <div aria-hidden className="tabs-scene bright">
            {['mine', 'other'].map((name) => (
              <div key={name} className={`window window-${name}`}>
                <span className="flex gap-1.5 px-3.5 py-3">{['pink', 'yellow', 'green'].map((tone) => <i key={tone} data-tone={tone} className="size-2.5 rounded-full bg-tone" />)}</span>
                <div className="window-board" style={{ '--step': spot } as React.CSSProperties}>
                  {TRAYS.map((status, i) => (
                    <div key={status} className="tray flex flex-col gap-2 p-2.5" data-tone={STATUS_TONES[status]}>
                      <StatusGlyph status={status} size={15} />
                      <div className="window-rest flex flex-col gap-2" data-pushed={i === spot}>
                        <BlankTile tone={i === 1 ? 'orange' : 'blue'} lines={i === 1 ? [80, 50] : [72]} person={i === 2 ? 'teal' : undefined} />
                      </div>
                    </div>
                  ))}
                  <div data-tone="pink" className="window-tile"><i className="w-4/5" /><i className="w-1/2" /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <ul className="mt-24 grid gap-x-12 gap-y-10 md:grid-cols-3">
          {FACTS.map(({ title, text }) => (
            <li key={title}>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-1.5 max-w-[42ch] text-md text-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
