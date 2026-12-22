import { urgencyOf } from '@/lib/dates'
import { PRIORITIES, type Priority, type Task } from '@/data/types'

/** Stands for "nobody" in the assignee filter. */
export const UNASSIGNED = 'none'

export const DUE_FILTERS = ['overdue', 'soon'] as const
export type DueFilter = (typeof DUE_FILTERS)[number]

export interface Filters {
  query: string
  priorities: Priority[]
  assignees: string[]
  labels: string[]
  due: DueFilter | null
}

export const NO_FILTERS: Filters = { query: '', priorities: [], assignees: [], labels: [], due: null }

export const isFiltering = (f: Filters) =>
  f.query.trim() !== '' || f.priorities.length + f.assignees.length + f.labels.length > 0 || f.due !== null

type Filterable = Pick<Task, 'title' | 'status' | 'priority' | 'due_date' | 'assigneeIds' | 'labelIds'>

/** Choices within one filter widen the result (OR); separate filters narrow it (AND). */
export function matches(task: Filterable, filters: Filters, today: Date): boolean {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean)
  const title = task.title.toLowerCase()
  if (!words.every((word) => title.includes(word))) return false

  if (filters.priorities.length && !filters.priorities.includes(task.priority)) return false
  if (filters.labels.length && !filters.labels.some((id) => task.labelIds.includes(id))) return false
  if (
    filters.assignees.length &&
    !filters.assignees.some((id) =>
      id === UNASSIGNED ? task.assigneeIds.length === 0 : task.assigneeIds.includes(id),
    )
  ) {
    return false
  }

  if (filters.due) {
    const urgency = urgencyOf(task, today)
    if (filters.due === 'overdue') return urgency === 'overdue'
    return urgency === 'today' || urgency === 'soon'
  }
  return true
}

// Filters live in the address bar, so a filtered board survives a reload and
// can be bookmarked.

const list = (params: URLSearchParams, key: string) => params.get(key)?.split(',').filter(Boolean) ?? []

export function readFilters(params: URLSearchParams): Filters {
  const due = params.get('due')
  return {
    query: params.get('q') ?? '',
    priorities: PRIORITIES.filter((p) => list(params, 'priority').includes(p)),
    assignees: list(params, 'assignee'),
    labels: list(params, 'label'),
    due: DUE_FILTERS.find((d) => d === due) ?? null,
  }
}

export function writeFilters(params: URLSearchParams, filters: Filters): void {
  const values = {
    q: filters.query,
    priority: filters.priorities.join(','),
    assignee: filters.assignees.join(','),
    label: filters.labels.join(','),
    due: filters.due ?? '',
  }
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
}
