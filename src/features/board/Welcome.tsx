import { useRef, useState, type CSSProperties } from 'react'
import { Button } from '@/components/Button'
import type { SampleBoard } from '@/data/types'
import type { Point } from './deal'
import { makeSampleBoard } from './sample'
import { TaskCard } from './TaskCard'

/** Titles of the tiles held in the hand, left to right. */
const HAND = ['Draw the winter', 'Save file is lost', 'Let players remap', 'Color-blind friendly', 'Make the double jump']

interface WelcomeProps {
  /** False while the guest session is still being opened. */
  ready: boolean
  onDeal: (board: SampleBoard, from: Point) => void
  onStartEmpty: () => void
}

/** First visit: a hand of tiles, ready to be dealt onto the board. */
export function Welcome({ ready, onDeal, onStartEmpty }: WelcomeProps) {
  const [sample] = useState(makeSampleBoard)
  const hand = useRef<HTMLDivElement>(null)

  function deal() {
    const { left, top, width, height } = hand.current!.getBoundingClientRect()
    onDeal(sample, { x: left + width / 2, y: top + height / 2 })
  }

  return (
    <section className="grid min-h-0 flex-1 content-center gap-x-10 gap-y-16 overflow-x-hidden overflow-y-auto px-6 pt-6 pb-10 md:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:px-20">
      <div className="max-lg:order-last">
        <h2 className="text-hero font-extrabold tracking-[-0.045em]">Your move</h2>
        <p className="mt-5 max-w-[46ch] text-lg text-ink-2">
          A task board that handles like a board game. Pick a task up, carry it across, put it down. This one is private to you and saves as you go, with nothing to sign up for.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="primary" className="h-12 px-5 text-md" disabled={!ready} onClick={deal}>Deal a sample board</Button>
          <Button variant="ghost" className="h-12 px-4 text-md" disabled={!ready} onClick={onStartEmpty}>Start with an empty one</Button>
        </div>
      </div>
      <div ref={hand} aria-hidden className="hand mx-auto grid w-[208px] pt-6 [--spread:7deg] md:w-[264px] md:[--spread:10deg] lg:scale-115 xl:scale-130">
        {HAND.map((start, n) => {
          const task = sample.tasks.find((t) => t.title.startsWith(start))!
          return (
            <div key={start} className="tile min-h-36" style={{ '--n': n } as CSSProperties}>
              <TaskCard task={{ ...task, commentCount: 0, created_at: '', updated_at: '' }} members={sample.members} labels={sample.labels} />
            </div>
          )
        })}
      </div>
    </section>
  )
}
