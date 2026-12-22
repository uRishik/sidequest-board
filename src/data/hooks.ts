import { useCallback, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { explain, isConnectionError } from '@/lib/errors'
import type { PositionChange } from '@/lib/ordering'
import { supabase } from '@/lib/supabase'
import * as api from './api'
import type { Color, Comment, NewTask, Tag, Task, TaskPatch } from './types'

const keys = {
  tasks: ['tasks'] as const,
  tags: (table: api.TagTable) => ['tags', table] as const,
  comments: (taskId: string) => ['comments', taskId] as const,
  activity: (taskId: string) => ['activity', taskId] as const,
}

const WRITE = ['write'] as const

// --- Reading ---------------------------------------------------------------

export const useTasks = () => useQuery({ queryKey: keys.tasks, queryFn: api.fetchTasks })
export const useMembers = () => useQuery({ queryKey: keys.tags('members'), queryFn: () => api.fetchTags('members') })
export const useLabels = () => useQuery({ queryKey: keys.tags('labels'), queryFn: () => api.fetchTags('labels') })
export const useComments = (taskId: string) =>
  useQuery({ queryKey: keys.comments(taskId), queryFn: () => api.fetchComments(taskId) })
export const useActivity = (taskId: string) =>
  useQuery({ queryKey: keys.activity(taskId), queryFn: () => api.fetchActivity(taskId) })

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
    onSettled: () => {
      // Refetch once the last queued write is done; earlier would flash old data.
      if (client.isMutating({ mutationKey: WRITE }) === 1) void client.invalidateQueries()
    },
  })

  function write(vars: V) {
    // A refetch that is already running would bring back the old state.
    void client.cancelQueries({}, { revert: false })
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
  const original = Object.fromEntries(
    Object.keys(patch).map((k) => [k, before[k as keyof TaskPatch]]),
  ) as TaskPatch
  return () => editTask(client, id, (t) => ({ ...t, ...original }))
}

/** Adds an item to a cached list; the undo removes it again. */
function addTo<T extends { id: string }>(client: QueryClient, key: readonly unknown[], item: T): () => void {
  client.setQueryData<T[]>(key, (items) => [...(items ?? []), item])
  return () => client.setQueryData<T[]>(key, (items) => items?.filter((i) => i.id !== item.id))
}

/** Removes an item from a cached list; the undo puts it back where it was. */
function removeFrom<T extends { id: string }>(client: QueryClient, key: readonly unknown[], id: string): () => void {
  const items = client.getQueryData<T[]>(key) ?? []
  const index = items.findIndex((i) => i.id === id)
  const removed = items[index]
  if (!removed) return () => {}
  client.setQueryData<T[]>(key, items.filter((i) => i.id !== id))
  return () => client.setQueryData<T[]>(key, (now) => now?.toSpliced(index, 0, removed))
}

export const useCreateTask = () =>
  useWrite<NewTask>({
    send: api.createTask,
    failed: 'Task not created',
    apply: (client, task) => {
      const now = new Date().toISOString()
      return addTo<Task>(client, keys.tasks, { ...task, commentCount: 0, created_at: now, updated_at: now })
    },
  })

export const useUpdateTask = () =>
  useWrite<{ id: string; patch: TaskPatch }>({
    send: ({ id, patch }) => api.updateTask(id, patch),
    failed: 'Change not saved',
    apply: (client, { id, patch }) => patchTask(client, id, patch),
  })

export const useMoveTask = () =>
  useWrite<{ id: string; patch: TaskPatch; others: PositionChange[] }>({
    send: ({ id, patch, others }) => api.moveTask(id, patch, others),
    failed: 'Card moved back',
    apply: (client, { id, patch, others }) => {
      const undos = [
        patchTask(client, id, patch),
        ...others.map((o) => patchTask(client, o.id, { position: o.position })),
      ]
      return () => undos.forEach((undo) => undo())
    },
  })

export const useDeleteTask = () =>
  useWrite<string>({
    send: api.deleteTask,
    failed: 'Task not deleted',
    apply: (client, id) => removeFrom<Task>(client, keys.tasks, id),
  })

const LINK_FIELD = { members: 'assigneeIds', labels: 'labelIds' } as const

export const useToggleTag = (table: api.TagTable) =>
  useWrite<{ taskId: string; tagId: string; on: boolean }>({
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
    send: (tag) => api.createTag(table, tag),
    failed: table === 'members' ? 'Teammate not added' : 'Label not created',
    apply: (client, tag) => addTo<Tag>(client, keys.tags(table), { ...tag, created_at: new Date().toISOString() }),
  })

export const useUpdateTag = (table: api.TagTable) =>
  useWrite<{ id: string; patch: Partial<Pick<Tag, 'name' | 'color'>> }>({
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
    send: (id) => api.deleteTag(table, id),
    failed: table === 'members' ? 'Teammate not removed' : 'Label not deleted',
    apply: (client, id) => removeFrom<Tag>(client, keys.tags(table), id),
  })

export const useCreateComment = (taskId: string) =>
  useWrite<{ id: string; body: string }>({
    send: ({ id, body }) => api.createComment({ id, task_id: taskId, body }),
    failed: 'Comment not posted',
    apply: (client, { id, body }) => {
      const undo = addTo<Comment>(client, keys.comments(taskId), {
        id, body, task_id: taskId, created_at: new Date().toISOString(),
      })
      const count = (by: number) => editTask(client, taskId, (t) => ({ ...t, commentCount: t.commentCount + by }))
      count(1)
      return () => {
        undo()
        count(-1)
      }
    },
  })

export const useDeleteComment = (taskId: string) =>
  useWrite<string>({
    send: api.deleteComment,
    failed: 'Comment not deleted',
    apply: (client, id) => {
      const undo = removeFrom<Comment>(client, keys.comments(taskId), id)
      const count = (by: number) => editTask(client, taskId, (t) => ({ ...t, commentCount: t.commentCount + by }))
      count(-1)
      return () => {
        undo()
        count(1)
      }
    },
  })

// --- Live updates ----------------------------------------------------------

/**
 * Keeps other open tabs in step. The database pings this guest's private
 * channel after every change; the ping carries no data, it only says "refetch".
 */
export function useLiveBoard(userId: string) {
  const client = useQueryClient()

  const refresh = useCallback(() => {
    // While this tab is saving, its own refetch is already on the way.
    if (client.isMutating({ mutationKey: WRITE }) === 0) void client.invalidateQueries({}, { cancelRefetch: false })
  }, [client])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let missed = false
    const channel = supabase
      .channel(`board:${userId}`, { config: { private: true } })
      .on('broadcast', { event: 'changed' }, () => {
        clearTimeout(timer)
        timer = setTimeout(refresh, 250)
      })
      .subscribe((status) => {
        // The client reconnects by itself, but pings sent meanwhile are gone.
        if (status === 'SUBSCRIBED' && missed) refresh()
        missed = status !== 'SUBSCRIBED'
      })
    return () => {
      clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
  }, [userId, refresh])
}
