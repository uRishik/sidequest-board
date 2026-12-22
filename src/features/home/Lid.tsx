import { useRef, type CSSProperties } from 'react'
import { Button } from '@/components/Button'
import type { SampleBoard } from '@/data/types'
import { TaskCard } from '@/features/board/TaskCard'
import type { WaysIn } from './Home'
import { RollAndMove } from './RollAndMove'

/** Titles of the tiles held in the hand, left to right. */
const HAND = ['Draw the winter', 'Save file is lost', 'Let players remap', 'Color-blind friendly', 'Make the double jump']

/** The first screen: what this is, a track to play with, and the tiles a new board is dealt from. */
export function Lid({ sample, ready, onDeal, onStartEmpty, onReturn }: WaysIn & { sample: SampleBoard }) {
  const hand = useRef<HTMLDivElement>(null)

  return (
    <div className="ground-lid relative flex min-h-[max(100svh,720px)] flex-col overflow-hidden pt-18">
      <div className="home-width relative grid flex-1 gap-x-6 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)]">
        <div className="z-10 self-center pt-4 pb-6 lg:pb-32">
          <h2 className="text-hero font-extrabold tracking-[-0.045em]">Your move</h2>
          <p className="mt-6 max-w-[40ch] text-lg text-ink-2 lg:max-xl:max-w-[32ch]">
            A task board that handles like a board game. Pick a task up, carry it across, put it down. This one is private to you and saves as you go, with nothing to sign up for.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 max-sm:flex-col max-sm:items-start">
            {onReturn ? (
              <Button variant="primary" className="btn-ink h-13 px-6 text-md" onClick={(event) => onReturn(event.currentTarget)}>Back to your board</Button>
            ) : (
              <>
                <Button variant="primary" className="btn-ink h-13 px-6 text-md" disabled={!ready} onClick={() => onDeal(hand.current!)}>Deal a sample board</Button>
                <Button variant="ghost" className="h-13 px-4 text-md max-sm:-ml-4" disabled={!ready} onClick={(event) => onStartEmpty(event.currentTarget)}>Start with an empty one</Button>
              </>
            )}
          </div>
        </div>
        <div className="lg:-mr-10 lg:pt-2 xl:-mr-16"><RollAndMove /></div>
      </div>

      <div ref={hand} aria-hidden className="hand">
        {HAND.map((start, n) => {
          const task = sample.tasks.find((t) => t.title.startsWith(start))!
          return (
            <div key={start} className="tile" style={{ '--n': n } as CSSProperties}>
              <TaskCard task={{ ...task, commentCount: 0, created_at: '', updated_at: '' }} members={sample.members} labels={sample.labels} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
