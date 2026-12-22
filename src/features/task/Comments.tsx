import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, IconButton } from '@/components/Button'
import { useComments, useCreateComment, useDeleteComment } from '@/data/hooks'
import { fullTime, timeAgo } from '@/lib/dates'
import { LoadFailed, LoadingLines } from './states'

export function Comments({ taskId }: { taskId: string }) {
  const comments = useComments(taskId)
  const create = useCreateComment(taskId)
  const remove = useDeleteComment(taskId)
  const [body, setBody] = useState('')

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (!body.trim()) return
    create({ id: crypto.randomUUID(), body: body.trim() })
    setBody('')
  }

  return (
    <>
      {comments.isPending && <LoadingLines />}
      {comments.isError && <LoadFailed what="Comments" onRetry={() => void comments.refetch()} />}
      {comments.data?.length === 0 && (
        <p className="py-1 text-ink-3">No comments yet. Leave a note, a decision or a link.</p>
      )}
      <ol className="flex flex-col gap-4">
        {comments.data?.map((comment) => (
          <li key={comment.id} className="group">
            <div className="flex h-6 items-center gap-2 text-sm">
              <span className="font-semibold">You</span>
              <time dateTime={comment.created_at} title={fullTime(comment.created_at)} className="text-ink-3">
                {timeAgo(comment.created_at)}
              </time>
              <IconButton
                label="Delete comment"
                className="ml-auto size-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                onClick={() => remove(comment.id)}
              >
                <Trash2 size={15} />
              </IconButton>
            </div>
            <p className="wrap-anywhere whitespace-pre-wrap">{comment.body}</p>
          </li>
        ))}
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
        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={!body.trim()} className="mb-1 h-8">
            Comment
          </Button>
        </div>
      </form>
    </>
  )
}
