import type { KeyboardEvent, ReactNode } from 'react'
import clsx from 'clsx'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'
import { IconButton } from '@/components/Button'
import { StatusGlyph } from '@/components/glyphs'
import { STATUS_NAMES, type Status, type Tag, type Task } from '@/data/types'
import { TaskCard } from './TaskCard'

const EMPTY_TEXT: Record<Status, string> = {
  todo: 'Nothing waiting. Add a task to line up what comes next.',
  in_progress: 'Drag a task here when you start on it.',
  in_review: 'Drag a task here when it needs a second look.',
  done: 'Finished tasks land here.',
}

interface ColumnProps {
  status: Status
  tasks: Task[]
  /** Number of tasks before filtering. */
  total: number
  members: Tag[]
  labels: Tag[]
  landedId: string | null
  dragging: boolean
  onAdd: (status: Status) => void
  onOpen: (id: string) => void
  onCardKey: (event: KeyboardEvent, task: Task) => void
}

export function Column({ status, tasks, total, members, labels, landedId, dragging, onAdd, onOpen, onCardKey }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: status })
  const name = STATUS_NAMES[status]
  const hidden = total - tasks.length

  return (
    <section
      ref={setNodeRef}
      aria-label={`${name}, ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`}
      data-column={status}
      className={clsx('tray flex min-h-0 flex-col max-md:w-[84vw] max-md:shrink-0', !dragging && 'max-md:snap-center')}
    >
      <header className="flex items-center gap-2 py-2.5 pr-2 pl-4">
        <StatusGlyph key={status === 'done' ? landedId : undefined} status={status} size={17} className={status === 'done' && landedId && tasks.some((t) => t.id === landedId) ? 'stamp' : undefined} />
        <h2 className="text-md font-semibold">{name}</h2>
        <span className="text-base text-ink-2 tabular-nums">{hidden > 0 ? `${tasks.length} of ${total}` : total}</span>
        <IconButton label={`Add a task to ${name}`} className="ml-auto" onClick={() => onAdd(status)}>
          <Plus size={18} strokeWidth={2.25} />
        </IconButton>
      </header>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul className="relative flex min-h-24 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-2.5 pt-1 pb-4">
          {tasks.map((task) => (
            <SortableCard key={task.id} task={task} landed={task.id === landedId} onOpen={onOpen} onKey={onCardKey}>
              <TaskCard task={task} members={members} labels={labels} />
            </SortableCard>
          ))}
          {tasks.length === 0 && (
            <li className="slot grid min-h-24 place-items-center px-6 py-5 text-center text-sm text-balance text-ink-2">
              {hidden > 0 ? `No matches here. ${hidden} hidden by filters.` : EMPTY_TEXT[status]}
            </li>
          )}
        </ul>
      </SortableContext>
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
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={clsx(isDragging && 'slot')}>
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
