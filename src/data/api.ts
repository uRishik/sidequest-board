import { hasCode } from '@/lib/errors'
import type { PositionChange } from '@/lib/ordering'
import { connect } from '@/lib/supabase'
import type { Activity, Comment, NewTask, SampleBoard, Status, Tag, Task, TaskPatch } from './types'

/**
 * Every call to Supabase. Nothing here sends a user_id: the database fills it
 * in from the session and row level security checks it.
 */

type TaskRow = Omit<Task, 'assigneeIds' | 'labelIds' | 'commentCount'> & {
  task_assignees: { member_id: string }[]
  task_labels: { label_id: string }[]
  comments: { count: number }[]
}

export async function fetchTasks(): Promise<Task[]> {
  const supabase = await connect()
  const { data } = await supabase
    .from('tasks')
    .select(
      'id, title, description, status, priority, due_date, position, created_at, updated_at,' +
        'task_assignees(member_id), task_labels(label_id), comments(count)',
    )
    .is('deleted_at', null)
    .is('comments.deleted_at', null)
    .overrideTypes<TaskRow[], { merge: false }>()
    .throwOnError()

  return data.map(({ task_assignees, task_labels, comments, ...task }) => ({
    ...task,
    assigneeIds: task_assignees.map((a) => a.member_id),
    labelIds: task_labels.map((l) => l.label_id),
    commentCount: comments[0]?.count ?? 0,
  }))
}

export async function createTask(task: NewTask): Promise<void> {
  const supabase = await connect()
  const { error } = await supabase.rpc('create_task', {
    p_id: task.id,
    p_title: task.title,
    p_description: task.description,
    p_status: task.status,
    p_priority: task.priority,
    p_due_date: task.due_date,
    p_position: task.position,
    p_assignee_ids: task.assigneeIds,
    p_label_ids: task.labelIds,
  })
  // The browser picks the id. If a retry finds it taken, the first attempt
  // arrived and only its reply was lost.
  if (error && !hasCode(error, '23505')) throw error
}

export async function updateTask(id: string, patch: TaskPatch): Promise<void> {
  const supabase = await connect()
  await supabase.from('tasks').update(patch).eq('id', id).throwOnError()
}

/** All in one statement, so a column is never left half reordered. */
export async function moveTasks(moves: (PositionChange & { status?: Status })[]): Promise<void> {
  const supabase = await connect()
  await supabase.rpc('move_tasks', { p_moves: moves }).throwOnError()
}

/** Deleting only hides a row, which is what makes undo possible. */
export async function setDeleted(table: 'tasks' | 'comments', id: string, deleted: boolean): Promise<void> {
  const supabase = await connect()
  // The database replaces this time with its own.
  await supabase
    .from(table)
    .update({ deleted_at: deleted ? new Date().toISOString() : null })
    .eq('id', id)
    .throwOnError()
}

/** Members and labels are the same shape, so one set of calls serves both. */
export type TagTable = 'members' | 'labels'

const LINKS = {
  members: { table: 'task_assignees', column: 'member_id' },
  labels: { table: 'task_labels', column: 'label_id' },
} as const

export async function fetchTags(table: TagTable): Promise<Tag[]> {
  const supabase = await connect()
  const { data } = await supabase
    .from(table)
    .select('id, name, color, created_at')
    .order('created_at')
    .order('id') // rows saved together can share a time
    .overrideTypes<Tag[], { merge: false }>()
    .throwOnError()
  return data
}

export async function createTag(table: TagTable, tag: Pick<Tag, 'id' | 'name' | 'color'>): Promise<void> {
  const supabase = await connect()
  const { error } = await supabase.from(table).insert(tag)
  // The same id twice is our own retry. The same name twice is a real conflict.
  if (error && !(hasCode(error, '23505') && error.message.includes('_pkey'))) throw error
}

export async function updateTag(
  table: TagTable,
  id: string,
  patch: Partial<Pick<Tag, 'name' | 'color'>>,
): Promise<void> {
  const supabase = await connect()
  await supabase.from(table).update(patch).eq('id', id).throwOnError()
}

export async function deleteTag(table: TagTable, id: string): Promise<void> {
  const supabase = await connect()
  await supabase.from(table).delete().eq('id', id).throwOnError()
}

export async function setTagOnTask(table: TagTable, taskId: string, tagId: string, on: boolean): Promise<void> {
  const supabase = await connect()
  const link = LINKS[table]
  if (on) {
    const { error } = await supabase.from(link.table).insert({ task_id: taskId, [link.column]: tagId })
    if (error && !hasCode(error, '23505')) throw error // already linked is fine
  } else {
    await supabase.from(link.table).delete().eq('task_id', taskId).eq(link.column, tagId).throwOnError()
  }
}

export async function fetchComments(taskId: string): Promise<Comment[]> {
  const supabase = await connect()
  const { data } = await supabase
    .from('comments')
    .select('id, task_id, body, created_at')
    .eq('task_id', taskId)
    .is('deleted_at', null)
    .order('created_at')
    .order('id') // rows saved together can share a time
    .overrideTypes<Comment[], { merge: false }>()
    .throwOnError()
  return data
}

export async function createComment(comment: Pick<Comment, 'id' | 'task_id' | 'body'>): Promise<void> {
  const supabase = await connect()
  const { error } = await supabase.from('comments').insert(comment)
  if (error && !hasCode(error, '23505')) throw error
}

/** A whole board in two steps: first the pieces, then what connects them. */
export async function createBoard({ members, labels, tasks, comments }: SampleBoard): Promise<void> {
  const supabase = await connect()
  const plain = ({ id, name, color }: Tag) => ({ id, name, color })
  await Promise.all([
    supabase.from('members').insert(members.map(plain)).throwOnError(),
    supabase.from('labels').insert(labels.map(plain)).throwOnError(),
    supabase
      .from('tasks')
      .insert(tasks.map(({ assigneeIds: _a, labelIds: _l, ...task }) => task))
      .throwOnError(),
  ])
  await Promise.all([
    supabase
      .from('task_assignees')
      .insert(tasks.flatMap((t) => t.assigneeIds.map((id) => ({ task_id: t.id, member_id: id }))))
      .throwOnError(),
    supabase
      .from('task_labels')
      .insert(tasks.flatMap((t) => t.labelIds.map((id) => ({ task_id: t.id, label_id: id }))))
      .throwOnError(),
    supabase
      .from('comments')
      .insert(comments.map(({ id, task_id, body }) => ({ id, task_id, body })))
      .throwOnError(),
  ])
}

export async function fetchActivity(taskId: string): Promise<Activity[]> {
  const supabase = await connect()
  const { data } = await supabase
    .from('activity')
    .select('id, kind, old_value, new_value, created_at')
    .eq('task_id', taskId)
    .order('id', { ascending: false })
    .overrideTypes<Activity[], { merge: false }>()
    .throwOnError()
  return data
}
