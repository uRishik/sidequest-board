import { useEffect } from 'react'
import {
  onlineManager,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { explain, isConnectionError } from '@/lib/errors'
import type { PositionChange } from '@/lib/ordering'
import { connect } from '@/lib/supabase'
import * as api from './api'
import {
  oldestFirst,
  type Color,
  type Comment,
  type NewTask,
  type SampleBoard,
  type Tag,
  type Task,
  type TaskPatch,
} from './types'

const keys = {
  tasks: ['tasks'] as const,
  tags: (table: api.TagTable) => ['tags', table] as const,
  comments: (taskId: string) => ['comments', taskId] as const,
  activity: (taskId: string) => ['activity', taskId] as const,
}

const WRITE = ['write'] as const

// --- Reading ---------------------------------------------------------------

export const useTasks = (enabled = true) => useQuery({ queryKey: keys.tasks, queryFn: api.fetchTasks, enabled })
export const useMembers = () => useQuery({ queryKey: keys.tags('members'), queryFn: () => api.fetchTags('members') })
export const useLabels = () => useQuery({ queryKey: keys.tags('labels'), queryFn: () => api.fetchTags('labels') })
export const useComments = (taskId: string) =>
  useQuery({ queryKey: keys.comments(taskId), queryFn: () => api.fetchComments(taskId) })
export const useActivity = (taskId: string) =>
  useQuery({ queryKey: keys.activity(taskId), queryFn: () => api.fetchActivity(taskId) })

// --- Staying in step with the server ----------------------------------------

type Table = api.TagTable | 'tasks' | 'comments' | 'task_assignees' | 'task_labels'

/** What has to be read again after a change to each table. */
const READS: Record<Table, QueryKey[]> = {
  tasks: [keys.tasks, ['activity']],
  task_assignees: [keys.tasks, ['activity']],
  task_labels: [keys.tasks, ['activity']],
  comments: [keys.tasks, ['comments']],
  members: [keys.tags('members'), keys.tasks, ['activity']],
  labels: [keys.tags('labels'), keys.tasks, ['activity']],
}

const ALL_TABLES = Object.keys(READS) as Table[]
const keysOf = (tables: Iterable<Table>) => new Set([...tables].flatMap((table) => READS[table]))

const changed = new Set<Table>()
let refetchTimer: ReturnType<typeof setTimeout> | undefined

/**
 * Our own save and the live ping it causes arrive moments apart, and quick
 * moves come in bursts. Waiting a beat turns all of that into one refetch.
 */
function refetchSoon(client: QueryClient, tables: Table[]) {
  for (const table of tables) changed.add(table)
  clearTimeout(refetchTimer)
  refetchTimer = setTimeout(() => {
    // A refetch now would flash old data. The save in progress asks again.
    if (client.isMutating({ mutationKey: WRITE }) > 0) return
    const stale = keysOf(changed)
    changed.clear()
    for (const queryKey of stale) void client.invalidateQueries({ queryKey })
  }, 250)
}

// --- Writing ---------------------------------------------------------------

/**
 * All writes work the same way: change the screen at once, send the request,
 * and if it fails undo just that change and say so.
 *
 * `apply` edits the cache and returns a function that reverses only what it
 * did, so one failed write cannot wipe out others made in the meantime. It
 * runs synchronously, in the same frame as the drop or click that caused it.
 * Requests go out one at a time (`scope`), so quick moves arrive in order.
 */
function useWrite<V>(options: {
  /** Tables this changes, and so what has to be read again. */
  touches: Table[]
  send: (vars: V) => Promise<unknown>
  apply: (client: QueryClient, vars: V) => () => void
  failed: string
}) {
  const client = useQueryClient()
  const { mutate } = useMutation<unknown, Error, { vars: V; undo: () => void }>({
    mutationKey: WRITE,
    scope: { id: 'write' },
    mutationFn: ({ vars }) => options.send(vars),
    retry: (count, error) => count < 2 && isConnectionError(error),
    onError: (error, { vars, undo }) => {
      undo()
      toast.error(options.failed, {
        description: explain(error),
        action: isConnectionError(error) ? { label: 'Try again', onClick: () => write(vars) } : undefined,
      })
    },
    onSettled: () => refetchSoon(client, options.touches),
  })

  function write(vars: V) {
    // A refetch that is already running would bring back the old state.
    for (const queryKey of keysOf(options.touches)) void client.cancelQueries({ queryKey }, { revert: false })
    mutate({ vars, undo: options.apply(client, vars) })
  }
  return write
}

function editTask(client: QueryClient, id: string, edit: (task: Task) => Task) {
  client.setQueryData<Task[]>(keys.tasks, (tasks) => tasks?.map((t) => (t.id === id ? edit(t) : t)))
}

function patchTask(client: QueryClient, id: string, patch: TaskPatch): () => void {
  const before = client.getQueryData<Task[]>(keys.tasks)?.find((t) => t.id === id)
  if (!before) return () => {}
  editTask(client, id, (t) => ({ ...t, ...patch }))
  const original = Object.fromEntries(Object.keys(patch).map((k) => [k, before[k as keyof TaskPatch]])) as TaskPatch
  return () => editTask(client, id, (t) => ({ ...t, ...original }))
}

/** Adds an item to a cached list, oldest first; the undo removes it again. */
function addTo<T extends { id: string; created_at: string }>(
  client: QueryClient,
  key: readonly unknown[],
  item: T,
): () => void {
  client.setQueryData<T[]>(key, (items) => [...(items ?? []), item].toSorted(oldestFirst))
  return () => client.setQueryData<T[]>(key, (items) => items?.filter((i) => i.id !== item.id))
}

/** Removes an item from a cached list; the undo puts it back where it was. */
function removeFrom<T extends { id: string }>(client: QueryClient, key: readonly unknown[], id: string): () => void {
  const items = client.getQueryData<T[]>(key) ?? []
  const index = items.findIndex((i) => i.id === id)
  const removed = items[index]
  if (!removed) return () => {}
  client.setQueryData<T[]>(
    key,
    items.filter((i) => i.id !== id),
  )
  return () => client.setQueryData<T[]>(key, (now) => now?.toSpliced(index, 0, removed))
}

export const useCreateTask = () =>
  useWrite<NewTask>({
    touches: ['tasks'],
    send: api.createTask,
    failed: 'Task not created',
    apply: (client, task) => {
      const now = new Date().toISOString()
      return addTo<Task>(client, keys.tasks, { ...task, commentCount: 0, created_at: now, updated_at: now })
    },
  })

export const useUpdateTask = () =>
  useWrite<{ id: string; patch: TaskPatch }>({
    touches: ['tasks'],
    send: ({ id, patch }) => api.updateTask(id, patch),
    failed: 'Change not saved',
    apply: (client, { id, patch }) => patchTask(client, id, patch),
  })

export const useMoveTask = () =>
  useWrite<{ id: string; patch: Pick<Task, 'status' | 'position'>; others: PositionChange[] }>({
    touches: ['tasks'],
    send: ({ id, patch, others }) => api.moveTasks([{ id, ...patch }, ...others]),
    failed: 'Card moved back',
    apply: (client, { id, patch, others }) => {
      const undos = [
        patchTask(client, id, patch),
        ...others.map((o) => patchTask(client, o.id, { position: o.position })),
      ]
      return () => undos.forEach((undo) => undo())
    },
  })

/** Deletes at once and offers the way back, which beats asking every time. */
export function useDeleteTask() {
  const restore = useWrite<Task>({
    touches: ['tasks'],
    send: (task) => api.setDeleted('tasks', task.id, false),
    failed: 'Task not restored',
    apply: (client, task) => addTo(client, keys.tasks, task),
  })
  const remove = useWrite<Task>({
    touches: ['tasks'],
    send: (task) => api.setDeleted('tasks', task.id, true),
    failed: 'Task not deleted',
    apply: (client, task) => removeFrom<Task>(client, keys.tasks, task.id),
  })
  return (task: Task) => {
    remove(task)
    toast('Task deleted', { duration: 8000, action: { label: 'Undo', onClick: () => restore(task) } })
  }
}

const LINK_FIELD = { members: 'assigneeIds', labels: 'labelIds' } as const

export const useToggleTag = (table: api.TagTable) =>
  useWrite<{ taskId: string; tagId: string; on: boolean }>({
    touches: [table === 'members' ? 'task_assignees' : 'task_labels'],
    send: ({ taskId, tagId, on }) => api.setTagOnTask(table, taskId, tagId, on),
    failed: table === 'members' ? 'Assignee not changed' : 'Label not changed',
    apply: (client, { taskId, tagId, on }) => {
      const field = LINK_FIELD[table]
      const set = (add: boolean) =>
        editTask(client, taskId, (t) => {
          const rest = t[field].filter((id) => id !== tagId)
          return { ...t, [field]: add ? [...rest, tagId] : rest }
        })
      set(on)
      return () => set(!on)
    },
  })

export const useCreateTag = (table: api.TagTable) =>
  useWrite<{ id: string; name: string; color: Color }>({
    touches: [table],
    send: (tag) => api.createTag(table, tag),
    failed: table === 'members' ? 'Teammate not added' : 'Label not created',
    apply: (client, tag) => addTo<Tag>(client, keys.tags(table), { ...tag, created_at: new Date().toISOString() }),
  })

export const useUpdateTag = (table: api.TagTable) =>
  useWrite<{ id: string; patch: Partial<Pick<Tag, 'name' | 'color'>> }>({
    touches: [table],
    send: ({ id, patch }) => api.updateTag(table, id, patch),
    failed: 'Change not saved',
    apply: (client, { id, patch }) => {
      const before = client.getQueryData<Tag[]>(keys.tags(table))?.find((t) => t.id === id)
      const set = (next: Partial<Tag>) =>
        client.setQueryData<Tag[]>(keys.tags(table), (tags) => tags?.map((t) => (t.id === id ? { ...t, ...next } : t)))
      set(patch)
      return () => before && set({ name: before.name, color: before.color })
    },
  })

export const useDeleteTag = (table: api.TagTable) =>
  useWrite<string>({
    touches: [table],
    send: (id) => api.deleteTag(table, id),
    failed: table === 'members' ? 'Teammate not removed' : 'Label not deleted',
    apply: (client, id) => removeFrom<Tag>(client, keys.tags(table), id),
  })

const countComments = (client: QueryClient, taskId: string, by: number) =>
  editTask(client, taskId, (t) => ({ ...t, commentCount: t.commentCount + by }))

/** A comment is in its own list and in the count on the card. */
function putComment(client: QueryClient, comment: Comment): () => void {
  const undo = addTo<Comment>(client, keys.comments(comment.task_id), comment)
  countComments(client, comment.task_id, 1)
  return () => {
    undo()
    countComments(client, comment.task_id, -1)
  }
}

export const useCreateComment = () =>
  useWrite<Comment>({
    touches: ['comments'],
    send: ({ id, task_id, body }) => api.createComment({ id, task_id, body }),
    failed: 'Comment not posted',
    apply: putComment,
  })

/** Hidden, not erased: useRestoreComment brings it back. */
export const useDeleteComment = () =>
  useWrite<Comment>({
    touches: ['comments'],
    send: (comment) => api.setDeleted('comments', comment.id, true),
    failed: 'Comment not deleted',
    apply: (client, comment) => {
      const undo = removeFrom<Comment>(client, keys.comments(comment.task_id), comment.id)
      countComments(client, comment.task_id, -1)
      return () => {
        undo()
        countComments(client, comment.task_id, 1)
      }
    },
  })

export const useRestoreComment = () =>
  useWrite<Comment>({
    touches: ['comments'],
    send: (comment) => api.setDeleted('comments', comment.id, false),
    failed: 'Comment not restored',
    apply: putComment,
  })

/** Puts a ready-made board on screen at once and saves it behind the scenes. */
export const useDealBoard = () =>
  useWrite<SampleBoard>({
    touches: ['members', 'labels', 'tasks', 'comments'],
    send: api.createBoard,
    failed: 'Sample board not saved',
    apply: (client, board) => {
      const before = [keys.tasks, keys.tags('members'), keys.tags('labels')].map(
        (key) => [key, client.getQueryData(key)] as const,
      )
      const now = new Date().toISOString()
      const commentsOn = (id: string) => board.comments.filter((c) => c.task_id === id)
      client.setQueryData<Tag[]>(keys.tags('members'), (tags) => [...(tags ?? []), ...board.members])
      client.setQueryData<Tag[]>(keys.tags('labels'), (tags) => [...(tags ?? []), ...board.labels])
      client.setQueryData<Task[]>(keys.tasks, (tasks) => [
        ...(tasks ?? []),
        ...board.tasks.map((t) => ({ ...t, commentCount: commentsOn(t.id).length, created_at: now, updated_at: now })),
      ])
      return () => before.forEach(([key, data]) => client.setQueryData(key, data))
    },
  })

/**
 * One save in flight survives a closed tab. Anything queued behind it, or
 * waiting for a connection, would be lost, so the browser asks first.
 */
export function useUnsavedWarning() {
  const client = useQueryClient()
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      const waiting = client.isMutating({ mutationKey: WRITE })
      if (waiting > 1 || (waiting > 0 && !onlineManager.isOnline())) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [client])
}

// --- Live updates ----------------------------------------------------------

/**
 * Keeps other open tabs in step. The database pings this guest's private
 * channel after every change; the ping only names the table that changed.
 */
export function useLiveBoard(userId: string | undefined) {
  const client = useQueryClient()

  useEffect(() => {
    if (!userId) return
    let missed = false
    let left = false
    let leave = () => {}
    void connect().then((supabase) => {
      if (left) return
      const channel = supabase
        .channel(`board:${userId}`, { config: { private: true } })
        .on('broadcast', { event: 'changed' }, ({ payload }) => refetchSoon(client, [payload.table as Table]))
        .subscribe((status) => {
          // The client reconnects by itself, but pings sent meanwhile are gone.
          if (status === 'SUBSCRIBED' && missed) refetchSoon(client, ALL_TABLES)
          missed = status !== 'SUBSCRIBED'
        })
      leave = () => void supabase.removeChannel(channel)
    })
    return () => {
      left = true
      leave()
    }
  }, [userId, client])
}
