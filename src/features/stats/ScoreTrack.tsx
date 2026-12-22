import { STATUS_TONES } from '@/components/glyphs'
import { STATUSES, type Task } from '@/data/types'
import { urgencyOf } from '@/lib/dates'
import { useToday } from '@/lib/useToday'

/** Past this many tasks single spaces get too thin to see, so they merge. */
const MAX_SPACES = 60

interface ScoreTrackProps {
  tasks: Task[]
  overdueOnly: boolean
  onToggleOverdue: () => void
}

/**
 * The board's summary, drawn like the score track around a board game: one
 * space per task, filling from the left as work gets done.
 */
export function ScoreTrack({ tasks, overdueOnly, onToggleOverdue }: ScoreTrackProps) {
  const today = useToday()
  const order = STATUSES.toReversed().map((status) => ({ status, count: tasks.filter((t) => t.status === status).length }))
  const done = order[0]!.count
  const overdue = tasks.filter((t) => urgencyOf(t, today) === 'overdue').length

  const spaces = tasks.length > MAX_SPACES
    ? order.filter((o) => o.count > 0).map((o) => ({ key: o.status, status: o.status, grow: o.count }))
    : order.flatMap((o) => Array.from({ length: o.count }, () => o.status)).map((status, i) => ({ key: String(i), status, grow: 1 }))

  return (
    <div className="flex min-w-0 flex-1 items-center gap-x-5 gap-y-2 max-sm:flex-col max-sm:items-stretch">
      <div aria-hidden className="flex h-3 max-w-[460px] min-w-0 flex-1 gap-[3px] max-sm:min-h-3 max-sm:max-w-none">
        {spaces.map(({ key, status, grow }) => (
          <span
            key={key}
            data-tone={STATUS_TONES[status]}
            style={{ flexGrow: grow }}
            className={`max-w-full basis-0 rounded-[3px] transition-colors duration-300 ${status === 'todo' ? 'bg-tray shadow-[inset_0_2px_0_var(--tray-lip)]' : 'bg-tone'}`}
          />
        ))}
      </div>
      <p className="flex items-center gap-4 whitespace-nowrap text-ink-2">
        <span><Count>{tasks.length}</Count> {tasks.length === 1 ? 'task' : 'tasks'}</span>
        <span><Count>{done}</Count> done</span>
        {overdue > 0 || overdueOnly ? (
          <button type="button" aria-pressed={overdueOnly} onClick={onToggleOverdue} data-tone="red" className="-mx-1.5 rounded-md px-1.5 py-1 text-tone-text hover:bg-tone-soft aria-pressed:bg-tone-soft">
            <span className="font-semibold tabular-nums">{overdue}</span> overdue
          </button>
        ) : (
          <span><Count>{0}</Count> overdue</span>
        )}
      </p>
    </div>
  )
}

const Count = ({ children }: { children: number }) => <span className="font-semibold text-ink tabular-nums">{children}</span>
