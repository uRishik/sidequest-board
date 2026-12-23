import { useState, type FormEvent } from 'react'
import { Trash2, UserRound } from 'lucide-react'
import { Button, IconButton } from '@/components/Button'
import { LinkedText } from '@/components/Links'
import { useComments, useCreateComment, useDeleteComment, useRestoreComment } from '@/data/hooks'
import { oldestFirst, type Comment } from '@/data/types'
import { fullTime, timeAgo } from '@/lib/dates'
import { useNow } from '@/lib/useNow'
import { LoadFailed, LoadingLines } from './states'

/** The bin button is gone once it is pressed, so focus moves to the way back. */
const focusOnMount = (button: HTMLButtonElement | null) => button?.focus()

export function Comments({ taskId }: { taskId: string }) {
  const comments = useComments(taskId)
  const create = useCreateComment()
  const remove = useDeleteComment()
  const restore = useRestoreComment()
  const now = useNow()
  const [body, setBody] = useState('')
  /** The last one deleted keeps its place, with a way to bring it back. */
  const [deleted, setDeleted] = useState<Comment | null>(null)

  const entries = (comments.data ?? []).filter((c) => c.id !== deleted?.id)
  if (deleted) entries.push(deleted)
  entries.sort(oldestFirst)

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (!body.trim()) return
    create({ id: crypto.randomUUID(), task_id: taskId, body: body.trim(), created_at: new Date().toISOString() })
    setBody('')
  }

  return (
    <>
      {comments.isPending && <LoadingLines />}
      {comments.isError && <LoadFailed what="Comments" onRetry={() => void comments.refetch()} />}
      {comments.isSuccess && entries.length === 0 && (
        <p className="py-1 text-ink-3">No comments yet. Leave a note, a decision or a link.</p>
      )}
      <ol className="flex flex-col gap-4">
        {entries.map((comment) =>
          comment === deleted ? (
            <li
              key={comment.id}
              className="flex items-center justify-between rounded-lg bg-field py-1 pr-1 pl-3 text-ink-2"
            >
              <output>Comment deleted</output>
              <Button
                ref={focusOnMount}
                variant="ghost"
                className="h-8 px-3"
                onClick={() => {
                  restore(comment)
                  setDeleted(null)
                }}
              >
                Undo
              </Button>
            </li>
          ) : (
            <li key={comment.id} className="group flex gap-2.5">
              <span data-tone="slate" className="token grid size-7 shrink-0 place-items-center rounded-full">
                <UserRound size={15} strokeWidth={2.25} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex h-7 items-center gap-2 text-sm">
                  <span className="font-semibold">You</span>
                  <time dateTime={comment.created_at} title={fullTime(comment.created_at)} className="text-ink-3">
                    {timeAgo(comment.created_at, now)}
                  </time>
                  <IconButton
                    label="Delete comment"
                    className="ml-auto size-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                    onClick={() => {
                      remove(comment)
                      setDeleted(comment)
                    }}
                  >
                    <Trash2 size={15} />
                  </IconButton>
                </div>
                <p className="wrap-anywhere whitespace-pre-wrap">
                  <LinkedText>{comment.body}</LinkedText>
                </p>
              </div>
            </li>
          ),
        )}
      </ol>
      <form
        onSubmit={submit}
        className="mt-4 rounded-xl bg-field p-2 focus-within:outline-2 focus-within:outline-focus"
      >
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit()
          }}
          maxLength={4000}
          rows={2}
          placeholder="Write a comment"
          aria-label="Write a comment"
          className="block field-sizing-content max-h-48 min-h-14 w-full bg-transparent px-1.5 py-1 outline-none max-sm:text-[16px]"
        />
        {body.trim() && (
          <div className="flex justify-end">
            <Button type="submit" variant="primary" className="mb-1 h-8">
              Comment
            </Button>
          </div>
        )}
      </form>
    </>
  )
}
