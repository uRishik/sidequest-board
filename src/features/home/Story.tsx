import { useEffect, useRef, useState } from 'react'
import { StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES, type SampleBoard, type Task } from '@/data/types'
import { TaskCard } from '@/features/board/TaskCard'
import { Face } from '@/features/cast/Face'
import { COLUMN_CAST, type Paper } from '@/features/cast/moods'
import { Stage } from './Stage'

const STEPS: { title: string; text: string; paper: Paper }[] = [
  {
    title: 'Write it down',
    text: 'Type a title and press Enter. Everything else can wait, and so can they.',
    paper: 'yellow',
  },
  {
    title: 'Pick it up',
    text: 'Drag it across and they wake up. Give it a date and a priority, and it speaks up as the day gets closer.',
    paper: 'cobalt',
  },
  {
    title: 'Pass it round',
    text: 'Put people on it and talk it over in the comments. Every change goes into its history by itself.',
    paper: 'pink',
  },
  {
    title: 'Put it down',
    text: 'Drop it in Done and enjoy the moment. Changed your mind? Pick it up again.',
    paper: 'green',
  },
]

/** One real task, followed through all four columns. The stage stays put while the page scrolls past it. */
export function Story({ sample }: { sample: SampleBoard }) {
  const [step, setStep] = useState(0)
  const marks = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // A step begins when its stretch of the page crosses the middle of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.find((entry) => entry.isIntersecting)
        if (reached) setStep(Number((reached.target as HTMLElement).dataset.step))
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    for (const mark of marks.current!.children) observer.observe(mark)
    return () => observer.disconnect()
  }, [])

  const status = STATUSES[step]!
  const { mood, look } = COLUMN_CAST[status]

  return (
    <section id="play" aria-labelledby="play-title" className="story">
      <Stage paper={STEPS[step]!.paper} className="story-stage">
        <div className="figure">
          <Face mood={mood} look={{ ...look, hair: status === 'in_review' ? 'tomato' : look.hair, shirt: 'white' }} />
          <div aria-hidden className="story-tile" data-step={step}>
            <div key={step} className="tile">
              <TaskCard task={taskAt(step, sample)} members={sample.members} labels={sample.labels} />
            </div>
          </div>
        </div>
        <div className="home-width words">
          <h2 id="play-title" className="poster-type text-xl">
            One task, four moves
          </h2>
          <ol className="story-steps">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} data-now={i === step}>
                <h3 className="poster-type text-display">{title}</h3>
                <p className="mt-5 max-w-[34ch] text-xl font-medium text-balance text-ink-2 max-lg:mt-3 max-lg:text-lg">
                  {text}
                </p>
              </li>
            ))}
          </ol>
          <ol aria-hidden className="story-rail">
            {STATUSES.map((name, i) => (
              <li key={name} data-past={i <= step}>
                <span className="flex items-center gap-2 max-sm:gap-1">
                  <StatusGlyph status={name} size={15} /> {STATUS_NAMES[name]}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Stage>
      <div ref={marks} aria-hidden className="story-marks">
        {STEPS.map(({ title }, i) => (
          <i key={title} data-step={i} />
        ))}
      </div>
    </section>
  )
}

/** The task gains a little more at every step. */
function taskAt(step: number, sample: SampleBoard): Task {
  const base = sample.tasks.find((t) => t.title.startsWith('Make the double jump'))!
  return {
    ...base,
    description: '',
    created_at: '',
    updated_at: '',
    status: STATUSES[step]!,
    priority: step >= 1 ? 'high' : 'normal',
    due_date: step >= 1 ? base.due_date : null,
    assigneeIds: step >= 2 ? sample.members.slice(0, 2).map((m) => m.id) : [],
    commentCount: step >= 2 ? 3 : 0,
  }
}
