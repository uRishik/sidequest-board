import {
  addDays,
  differenceInCalendarDays,
  format,
  formatDistanceStrict,
  isSameYear,
  nextMonday,
  parseISO,
} from 'date-fns'
import type { Task } from '@/data/types'

/** How pressing a due date is. Finished tasks are never pressing. */
export type Urgency = 'overdue' | 'today' | 'soon' | 'later'

const SOON_DAYS = 3

export function urgencyOf(task: Pick<Task, 'due_date' | 'status'>, today: Date): Urgency | null {
  if (!task.due_date) return null
  if (task.status === 'done') return 'later'
  const days = differenceInCalendarDays(parseISO(task.due_date), today)
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  return days <= SOON_DAYS ? 'soon' : 'later'
}

/** Short text for a card badge: "2 days overdue", "Due in 2 days", "Dec 28". */
export function dueText(task: Pick<Task, 'due_date' | 'status'>, today: Date): string {
  const date = parseISO(task.due_date!)
  const days = differenceInCalendarDays(date, today)
  if (task.status !== 'done') {
    if (days < 0) return days === -1 ? '1 day overdue' : `${-days} days overdue`
    if (days === 0) return 'Due today'
    if (days === 1) return 'Due tomorrow'
    if (days <= SOON_DAYS) return `Due in ${days} days`
  }
  return format(date, isSameYear(date, today) ? 'MMM d' : 'MMM d, yyyy')
}

export const toDateValue = (date: Date) => format(date, 'yyyy-MM-dd')

export function quickDates(today: Date) {
  return [
    { label: 'Today', value: toDateValue(today) },
    { label: 'Tomorrow', value: toDateValue(addDays(today, 1)) },
    { label: 'Next Monday', value: toDateValue(nextMonday(today)) },
  ]
}

export const longDate = (value: string) => format(parseISO(value), 'EEE, MMM d, yyyy')

export function timeAgo(timestamp: string, now: number): string {
  const seconds = (now - parseISO(timestamp).getTime()) / 1000
  return seconds < 45 ? 'just now' : formatDistanceStrict(parseISO(timestamp), now, { addSuffix: true })
}

export const fullTime = (timestamp: string) => format(parseISO(timestamp), "MMM d, yyyy 'at' h:mm a")
