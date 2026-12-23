import type { ReactNode } from 'react'
import { CalendarDays, PencilLine, Sparkle, Tag as TagIcon, UserRound } from 'lucide-react'
import { PriorityDie, StatusGlyph } from '@/components/glyphs'
import { useActivity } from '@/data/hooks'
import { PRIORITY_NAMES, STATUS_NAMES, type Activity, type Priority, type Status } from '@/data/types'
import { useNow } from '@/lib/useNow'
import { fullTime, longDate, timeAgo } from '@/lib/dates'
import { LoadFailed, LoadingLines } from './states'

const B = ({ children }: { children: ReactNode }) => <span className="font-medium text-ink">{children}</span>

/** Turns one log entry into an icon and a sentence. */
function describe({ kind, old_value: from, new_value: to }: Activity): { icon: ReactNode; text: ReactNode } {
  switch (kind) {
    case 'created':
      return {
        icon: <Sparkle size={15} />,
        text: (
          <>
            Created in <B>{STATUS_NAMES[to as Status]}</B>
          </>
        ),
      }
    case 'status':
      return {
        icon: <StatusGlyph status={to as Status} size={15} />,
        text: (
          <>
            Moved from <B>{STATUS_NAMES[from as Status]}</B> to <B>{STATUS_NAMES[to as Status]}</B>
          </>
        ),
      }
    case 'title':
      return {
        icon: <PencilLine size={15} />,
        text: (
          <>
            Renamed from <B>{from}</B>
          </>
        ),
      }
    case 'description':
      return { icon: <PencilLine size={15} />, text: 'Edited the description' }
    case 'priority':
      return {
        icon: <PriorityDie priority={to as Priority} size={15} />,
        text: (
          <>
            Priority changed from <B>{PRIORITY_NAMES[from as Priority]}</B> to <B>{PRIORITY_NAMES[to as Priority]}</B>
          </>
        ),
      }
    case 'due_date':
      return {
        icon: <CalendarDays size={15} />,
        text: to ? (
          <>
            Due date set to <B>{longDate(to)}</B>
          </>
        ) : (
          'Due date removed'
        ),
      }
    case 'assignee_added':
      return {
        icon: <UserRound size={15} />,
        text: (
          <>
            Assigned to <B>{to}</B>
          </>
        ),
      }
    case 'assignee_removed':
      return {
        icon: <UserRound size={15} />,
        text: (
          <>
            <B>{from}</B> unassigned
          </>
        ),
      }
    case 'label_added':
      return {
        icon: <TagIcon size={15} />,
        text: (
          <>
            Label <B>{to}</B> added
          </>
        ),
      }
    case 'label_removed':
      return {
        icon: <TagIcon size={15} />,
        text: (
          <>
            Label <B>{from}</B> removed
          </>
        ),
      }
  }
}

export function ActivityList({ taskId }: { taskId: string }) {
  const activity = useActivity(taskId)
  const now = useNow()
  if (activity.isPending) return <LoadingLines />
  if (activity.isError) return <LoadFailed what="Activity" onRetry={() => void activity.refetch()} />

  return (
    <ol className="flex flex-col">
      {activity.data.map((entry, i) => {
        const { icon, text } = describe(entry)
        const last = i === activity.data.length - 1
        return (
          <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!last && <span aria-hidden className="absolute top-6 bottom-0 left-[9.5px] w-px bg-line" />}
            <span aria-hidden className="grid size-5 shrink-0 place-items-center text-ink-3">
              {icon}
            </span>
            <p className="min-w-0 text-ink-3 wrap-anywhere">
              {text}
              <time dateTime={entry.created_at} title={fullTime(entry.created_at)} className="block text-xs leading-5">
                {timeAgo(entry.created_at, now)}
              </time>
            </p>
          </li>
        )
      })}
    </ol>
  )
}
