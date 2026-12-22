import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing'
import { STATUSES, type Status, type Task } from '@/data/types'

/**
 * Card order uses fractional indexing: each task stores a short string key and
 * the column is sorted by it. Putting a card between two others means making a
 * key between theirs, so a move writes one row however long the column is.
 */

type Ordered = Pick<Task, 'id' | 'position' | 'created_at'>

/** Plain code-unit comparison, matching the column's COLLATE "C" in Postgres. */
export function compareTasks(a: Ordered, b: Ordered): number {
  if (a.position !== b.position) return a.position < b.position ? -1 : 1
  if (a.created_at !== b.created_at) return a.created_at < b.created_at ? -1 : 1
  return a.id < b.id ? -1 : 1
}

export function groupByStatus(tasks: Task[]): Record<Status, Task[]> {
  const columns = Object.fromEntries(STATUSES.map((s) => [s, [] as Task[]])) as Record<Status, Task[]>
  for (const task of tasks) columns[task.status].push(task)
  for (const status of STATUSES) columns[status].sort(compareTasks)
  return columns
}

export interface PositionChange {
  id: string
  position: string
}

/**
 * Works out which rows to write so that `movedId` lands directly after
 * `afterId` (or first, when null).
 *
 * `column` is the full destination column in order, including cards a filter is
 * hiding. That is why the target is a neighbour and not an index: an index into
 * the visible cards would be wrong as soon as something is hidden.
 *
 * Almost always returns one change. If two tabs produced identical keys there
 * is no room between them, so the column is re-keyed instead.
 */
export function planMove(column: Ordered[], movedId: string, afterId: string | null): PositionChange[] {
  const others = column.filter((t) => t.id !== movedId)
  const index = afterId === null ? 0 : others.findIndex((t) => t.id === afterId) + 1
  const before = others[index - 1]?.position ?? null
  const after = others[index]?.position ?? null

  if (before === null || after === null || before < after) {
    return [{ id: movedId, position: generateKeyBetween(before, after) }]
  }

  const ids = others.map((t) => t.id)
  ids.splice(index, 0, movedId)
  const keys = generateNKeysBetween(null, null, ids.length)
  return ids.map((id, i) => ({ id, position: keys[i]! }))
}

/** The top of a column, where a task made elsewhere is noticed first. */
export function topPosition(column: Ordered[]): string {
  return generateKeyBetween(null, column[0]?.position ?? null)
}

/** The end of a column, for tasks typed one after another. */
export const bottomPosition = (lastPosition: string | null): string => generateKeyBetween(lastPosition, null)
