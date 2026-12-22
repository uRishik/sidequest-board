export const STATUSES = ['todo', 'in_progress', 'in_review', 'done'] as const
export type Status = (typeof STATUSES)[number]

export const PRIORITIES = ['low', 'normal', 'high'] as const
export type Priority = (typeof PRIORITIES)[number]

export const COLORS = ['blue', 'orange', 'green', 'plum', 'teal', 'pink', 'yellow', 'red'] as const
export type Color = (typeof COLORS)[number]

export const STATUS_NAMES: Record<Status, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

export const PRIORITY_NAMES: Record<Priority, string> = { low: 'Low', normal: 'Normal', high: 'High' }

export interface Task {
  id: string
  title: string
  description: string
  status: Status
  priority: Priority
  /** Calendar date, `yyyy-MM-dd`, with no time zone attached. */
  due_date: string | null
  /** Fractional index; see lib/ordering.ts. */
  position: string
  created_at: string
  updated_at: string
  assigneeIds: string[]
  labelIds: string[]
  commentCount: number
}

/** The columns of a task a guest is allowed to change. */
export type TaskPatch = Partial<
  Pick<Task, 'title' | 'description' | 'status' | 'priority' | 'due_date' | 'position'>
>

export type NewTask = Pick<
  Task,
  'id' | 'title' | 'description' | 'status' | 'priority' | 'due_date' | 'position' | 'assigneeIds' | 'labelIds'
>

/** Team members and labels share a shape: something with a name and a color. */
export interface Tag {
  id: string
  name: string
  color: Color
  created_at: string
}

export interface Comment {
  id: string
  task_id: string
  body: string
  created_at: string
}

/** Oldest first, in the order the server uses. */
export const oldestFirst = (a: { id: string; created_at: string }, b: { id: string; created_at: string }) =>
  Date.parse(a.created_at) - Date.parse(b.created_at) || (a.id < b.id ? -1 : 1)

export interface SampleBoard {
  members: Tag[]
  labels: Tag[]
  tasks: NewTask[]
  comments: Comment[]
}

export type ActivityKind =
  | 'created'
  | 'status'
  | 'title'
  | 'description'
  | 'priority'
  | 'due_date'
  | 'assignee_added'
  | 'assignee_removed'
  | 'label_added'
  | 'label_removed'

export interface Activity {
  id: number
  kind: ActivityKind
  old_value: string | null
  new_value: string | null
  created_at: string
}
