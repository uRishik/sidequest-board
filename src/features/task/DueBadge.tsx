import clsx from 'clsx'
import { AlarmClock, CalendarDays, CircleAlert } from 'lucide-react'
import type { Task } from '@/data/types'
import { dueText, urgencyOf, type Urgency } from '@/lib/dates'
import { useToday } from '@/lib/useToday'

/** The closer the date, the louder the badge: plain, tinted, then solid. */
const LOOKS: Record<Urgency, { tone: string; icon: typeof AlarmClock; className: string }> = {
  overdue: { tone: 'red', icon: CircleAlert, className: 'bg-tone text-[#fff] px-1.5' },
  today: { tone: 'yellow', icon: AlarmClock, className: 'bg-tone text-[#15123a] px-1.5' },
  soon: { tone: 'yellow', icon: CalendarDays, className: 'bg-tone-soft text-tone-text px-1.5' },
  later: { tone: 'slate', icon: CalendarDays, className: 'text-ink-3' },
}

export function DueBadge({ task }: { task: Pick<Task, 'due_date' | 'status'> }) {
  const today = useToday()
  const urgency = urgencyOf(task, today)
  if (!urgency) return null
  const { tone, icon: Icon, className } = LOOKS[urgency]
  return (
    <span
      data-tone={tone}
      className={clsx(
        'inline-flex shrink-0 items-center gap-1 rounded-[5px] py-0.5 text-xs font-medium whitespace-nowrap',
        className,
      )}
    >
      <Icon size={13} strokeWidth={2.25} aria-hidden />
      {dueText(task, today)}
    </span>
  )
}
