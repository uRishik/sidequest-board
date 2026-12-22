import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { STATUS_TONES, StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES, type SampleBoard, type Task } from '@/data/types'
import { ScoreTrack } from '@/features/stats/ScoreTrack'
import { TaskCard } from '@/features/board/TaskCard'
import { BlankTile } from './BlankTile'

const STEPS = [
  { title: 'Write it down', text: 'Type a title and press Enter. Everything else can wait until you know it.' },
  { title: 'Pick it up', text: 'Drag it across when you start. Give it a date and a priority, and it speaks up as the day gets closer.' },
  { title: 'Pass it round', text: 'Put people on it and talk it over in the comments. Every change is written into its history for you.' },
  { title: 'Put it down', text: 'Drop it in Done and the score track fills by one space. Changed your mind? Pick it up again.' },
]

/** Tiles that sit still while the one in the story travels past. */
const BACKDROP = [
  [<BlankTile key="a" tone="plum" lines={[90, 55]} person="pink" />, <BlankTile key="b" lines={[70]} />],
  [<BlankTile key="a" tone="orange" lines={[80, 92]} person="teal" />],
  [<BlankTile key="a" tone="green" lines={[62]} person="plum" />, <BlankTile key="b" tone="blue" lines={[88, 40]} />],
  [<BlankTile key="a" lines={[74]} person="blue" />, <BlankTile key="b" tone="plum" lines={[50]} />],
]
const COUNTS = [2, 1, 2, 2]

/** One real task, followed through all four columns as the page scrolls. */
export function Story({ sample }: { sample: SampleBoard }) {
  const [step, setStep] = useState(0)
  const steps = useRef<HTMLOListElement>(null)

  useEffect(() => {
    // A step counts once it crosses the middle of the space the text has. On
    // phones that is the lower part of the screen, under the board.
    const [above, below] = matchMedia('(min-width: 1024px)').matches ? [50, 50] : [78, 22]
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.find((entry) => entry.isIntersecting)
        if (reached) setStep(Number((reached.target as HTMLElement).dataset.step))
      },
      { rootMargin: `-${above}% 0px -${below}% 0px` },
    )
    for (const item of steps.current!.children) observer.observe(item)
    return () => observer.disconnect()
  }, [])

  const { traveller, everything } = tasksAt(step, sample)

  return (
    <section id="play" aria-labelledby="play-title" className="ground-sky">
      <div className="home-width grid gap-x-16 lg:grid-cols-[minmax(0,0.5fr)_minmax(0,1fr)]">
        <h2 id="play-title" className="home-title pt-24 lg:col-span-2 lg:pt-36 lg:pb-16">One task, four moves</h2>

        <div aria-hidden className="sticky top-0 z-10 h-[56svh] overflow-hidden bg-table pt-6 max-lg:-mx-6 lg:top-[calc(50svh-250px)] lg:order-last lg:h-[500px] lg:self-start lg:overflow-visible lg:bg-transparent lg:pt-0">
          <div className="mb-5 flex max-lg:px-6"><ScoreTrack tasks={everything} overdueOnly={false} onToggleOverdue={() => {}} /></div>
          <div className="story-board" style={{ '--step': step } as CSSProperties}>
            {STATUSES.map((status, column) => (
              <div key={status} className="tray story-tray" data-tone={STATUS_TONES[status]} data-target={column === step}>
                <p className="flex items-center gap-2 px-1 pb-2.5 text-base font-semibold whitespace-nowrap"><StatusGlyph status={status} size={15} /> {STATUS_NAMES[status]}</p>
                <div className="story-rest" data-pushed={column === step}>{BACKDROP[column]}</div>
              </div>
            ))}
            <div className="story-traveller">
              <div key={step} className="tile story-tile"><TaskCard task={traveller} members={sample.members} labels={sample.labels} /></div>
            </div>
          </div>
        </div>

        <ol ref={steps} className="pb-[12svh] lg:pb-[20svh]">
          {STEPS.map(({ title, text }, i) => (
            <li key={title} data-step={i} data-now={i === step} className="story-step flex min-h-[44svh] flex-col justify-center lg:min-h-[62svh]">
              <h3 className="flex items-center gap-3 text-3xl font-bold tracking-[-0.02em] lg:text-[40px] lg:leading-11"><StatusGlyph status={STATUSES[i]!} size={24} /> {title}</h3>
              <p className="mt-3 max-w-[38ch] text-lg text-ink-2">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** The travelling task gains a little more at every step; the rest only feed the score track. */
function tasksAt(step: number, sample: SampleBoard): { traveller: Task; everything: Task[] } {
  const base = sample.tasks.find((t) => t.title.startsWith('Make the double jump'))!
  const blank: Task = { ...base, description: '', priority: 'normal', due_date: null, assigneeIds: [], commentCount: 0, created_at: '', updated_at: '' }
  const traveller: Task = {
    ...blank,
    status: STATUSES[step]!,
    priority: step >= 1 ? 'high' : 'normal',
    due_date: step >= 1 ? base.due_date : null,
    assigneeIds: step >= 2 ? sample.members.slice(0, 2).map((m) => m.id) : [],
    commentCount: step >= 2 ? 3 : 0,
  }
  const others = COUNTS.flatMap((count, column) => Array.from({ length: count }, () => ({ ...blank, status: STATUSES[column]! })))
  return { traveller, everything: [...others, traveller] }
}
