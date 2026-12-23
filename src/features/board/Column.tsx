import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import clsx from 'clsx'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { StatusGlyph } from '@/components/glyphs'
import { STATUS_NAMES, type Status, type Tag, type Task } from '@/data/types'
import { Face } from '@/features/cast/Face'
import { COLUMN_CAST, STATUS_PAPER } from '@/features/cast/moods'
import { QuickAdd } from './QuickAdd'
import { TaskCard } from './TaskCard'

const EMPTY_TEXT: Record<Status, string> = {
  todo: 'Nothing waiting. What comes next?',
  in_progress: 'Drag a task here when you start on it.',
  in_review: 'Drag a task here when it needs a second look.',
  done: 'Finished tasks land here.',
}

interface ColumnProps {
  status: Status
  tasks: Task[]
  /** Number of tasks the filters leave out. */
  hidden: number
  members: Tag[]
  labels: Tag[]
  landedId: string | null
  dragging: boolean
  /** A held card would drop here. */
  isTarget: boolean
  adding: boolean
  onAdding: (open: boolean) => void
  onAdd: (title: string) => void
  onDetails: (title: string) => void
  onOpen: (id: string) => void
  onCardKey: (event: KeyboardEvent, task: Task) => void
}

/**
 * The tray is only as tall as what is in it, but the whole height below it
 * still counts as this column when dropping a card.
 */
export function Column(props: ColumnProps) {
  const {
    status,
    tasks,
    hidden,
    members,
    labels,
    landedId,
    dragging,
    isTarget,
    adding,
    onAdding,
    onAdd,
    onDetails,
    onOpen,
    onCardKey,
  } = props
  const { setNodeRef } = useDroppable({ id: status })
  const list = useRef<HTMLUListElement>(null)
  const name = STATUS_NAMES[status]
  const cast = COLUMN_CAST[status]
  const justDone = status === 'done' && tasks.some((t) => t.id === landedId)

  // Everyone wakes up when a task is picked up, and holds their breath when it is
  // over their column. When the filters leave them nothing, they are at a loss.
  const lost = tasks.length === 0 && hidden > 0
  const mood = justDone
    ? 'starry'
    : lost
      ? 'unsure'
      : isTarget
        ? 'surprised'
        : dragging && cast.mood === 'asleep'
          ? 'awake'
          : cast.mood

  return (
    <section
      ref={setNodeRef}
      aria-label={`${name}, ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`}
      data-column={status}
      className={clsx('flex min-h-0 flex-col max-md:w-[84vw] max-md:shrink-0', !dragging && 'max-md:snap-center')}
    >
      <div data-paper={STATUS_PAPER[status]} data-target={isTarget} className="tray flex max-h-full min-h-0 flex-col">
        <header className="column-head">
          <StatusGlyph
            key={justDone ? landedId : undefined}
            status={status}
            size={17}
            className={justDone ? 'stamp' : undefined}
          />
          <h2 className="poster-type text-md">{name}</h2>
          <span className="ml-auto text-md font-bold tabular-nums">
            {hidden > 0 ? `${tasks.length} of ${tasks.length + hidden}` : tasks.length}
          </span>
        </header>

        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <ul
            ref={list}
            className="relative flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto px-2.5 pt-3 pb-3"
          >
            {tasks.map((task) => (
              <SortableCard key={task.id} task={task} landed={task.id === landedId} onOpen={onOpen} onKey={onCardKey}>
                <TaskCard task={task} members={members} labels={labels} />
              </SortableCard>
            ))}
            {tasks.length === 0 && hidden === 0 && !adding && (
              <li className="slot grid min-h-20 place-items-center px-6 py-4 text-center text-sm text-balance text-ink-2">
                {EMPTY_TEXT[status]}
              </li>
            )}
          </ul>
        </SortableContext>

        <QuickAdd
          status={status}
          open={adding}
          onOpenChange={onAdding}
          onAdd={(title) => {
            onAdd(title)
            // It joins the end of the list, right above the field.
            requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }))
          }}
          onDetails={onDetails}
        />
      </div>
      <div aria-hidden className="bystander">
        <Face mood={mood} look={cast.look} />
      </div>
    </section>
  )
}

interface SortableCardProps {
  task: Task
  landed: boolean
  onOpen: (id: string) => void
  onKey: (event: KeyboardEvent, task: Task) => void
  children: ReactNode
}

function SortableCard({ task, landed, onOpen, onKey, children }: SortableCardProps) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: task.id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={clsx(isDragging && 'slot')}
    >
      <button
        type="button"
        data-card={task.id}
        aria-describedby="card-help"
        onClick={() => onOpen(task.id)}
        {...listeners}
        onKeyDown={(event) => onKey(event, task)}
        className={clsx(
          'tile tile-press block w-full touch-manipulation select-none [-webkit-touch-callout:none]',
          landed && 'tile-landed',
          isDragging && 'invisible',
        )}
      >
        {children}
      </button>
    </li>
  )
}
