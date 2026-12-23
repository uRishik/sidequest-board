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
  const order = STATUSES.toReversed().map((status) => ({
    status,
    count: tasks.filter((t) => t.status === status).length,
  }))
  const done = order[0]!.count
  const overdue = tasks.filter((t) => urgencyOf(t, today) === 'overdue').length

  const spaces =
    tasks.length > MAX_SPACES
      ? order.filter((o) => o.count > 0).map((o) => ({ key: o.status, status: o.status, grow: o.count }))
      : order
          .flatMap((o) => Array.from({ length: o.count }, () => o.status))
          .map((status, i) => ({ key: String(i), status, grow: 1 }))

  return (
    <div className="flex min-w-0 flex-1 items-center gap-x-5 max-md:gap-x-3">
      <div aria-hidden className="bright flex h-3 max-w-[460px] min-w-0 flex-1 gap-[3px] max-md:max-w-none">
        {spaces.map(({ key, status, grow }) => (
          <span
            key={key}
            data-tone={STATUS_TONES[status]}
            style={{ flexGrow: grow }}
            className={`max-w-full basis-0 rounded-[3px] transition-colors duration-300 ${status === 'todo' ? 'bg-tray-lip' : 'bg-tone'}`}
          />
        ))}
      </div>
      <p className="flex items-center gap-4 whitespace-nowrap text-ink-2 max-md:gap-3 max-md:text-sm">
        <span>
          <Count>{done}</Count> of <Count>{tasks.length}</Count> done
        </span>
        {overdue > 0 || overdueOnly ? (
          <button
            type="button"
            aria-pressed={overdueOnly}
            onClick={onToggleOverdue}
            data-tone="red"
            className="rounded-md bg-tone-soft px-2 py-0.5 text-tone-text aria-pressed:bg-tone aria-pressed:text-[#fff]"
          >
            <span className="font-semibold tabular-nums">{overdue}</span> overdue
          </button>
        ) : (
          <span className="max-md:sr-only">
            <Count>{0}</Count> overdue
          </span>
        )}
      </p>
    </div>
  )
}

const Count = ({ children }: { children: number }) => (
  <span className="font-semibold text-ink tabular-nums">{children}</span>
)
