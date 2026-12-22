import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/Button'
import { Logo, StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES } from '@/data/types'
import { explain } from '@/lib/errors'
import { loadSampleBoard } from './sample'

const GHOST_HEIGHTS = [[92, 116, 72], [116, 92], [92, 72], [72, 92, 72]]

export function BoardSkeleton() {
  return (
    <output aria-label="Loading your board" className="flex min-h-0 flex-1 gap-3 overflow-hidden px-4 pb-4 md:gap-4 md:px-6 md:pb-6">
      {STATUSES.map((status, column) => (
        <div key={status} className="tray flex flex-1 flex-col gap-3 px-2.5 pt-3 max-md:w-[84vw] max-md:flex-none">
          <div className="flex items-center gap-2 px-1.5 pb-1.5 text-md font-semibold text-ink-2">
            <StatusGlyph status={status} size={17} /> {STATUS_NAMES[status]}
          </div>
          {GHOST_HEIGHTS[column]!.map((height, i) => (
            <div key={i} className="tile ghost" style={{ height, animationDelay: `${(column + i) * 120}ms` }} />
          ))}
        </div>
      ))}
    </output>
  )
}

/** First visit. Two ways in: start for real, or look around first. */
export function Welcome({ onAdd }: { onAdd: () => void }) {
  const client = useQueryClient()
  const sample = useMutation({
    mutationFn: loadSampleBoard,
    onError: (error) => toast.error('Sample board not loaded', { description: explain(error) }),
    onSettled: () => client.invalidateQueries(),
  })

  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center p-5">
      <div className="tile pointer-events-auto w-full max-w-md rounded-2xl p-7">
        <Logo size={40} />
        <h2 className="mt-4 text-xl font-semibold text-balance">Your board is ready</h2>
        <p className="mt-1.5 text-ink-3">
          Add a task and drag it across as the work moves along. Only you can see this board. It is tied to this browser, so there is nothing to sign up for.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button variant="primary" onClick={onAdd} disabled={sample.isPending}><Plus size={17} strokeWidth={2.5} aria-hidden /> Add a task</Button>
          <Button onClick={() => sample.mutate()} disabled={sample.isPending}>
            {sample.isPending ? 'Setting up the sample…' : 'Try a sample board'}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** A whole-screen problem: what happened, what to do, one button. */
export function Trouble({ title, detail, onRetry, busy }: { title: string; detail: string; onRetry?: () => void; busy?: boolean }) {
  return (
    <div className="grid min-h-0 flex-1 place-items-center p-5">
      <div role="alert" className="tile w-full max-w-md rounded-2xl p-7">
        <h2 className="text-xl font-semibold text-balance">{title}</h2>
        <p className="mt-1.5 text-ink-3">{detail}</p>
        {onRetry && <Button variant="primary" className="mt-6" onClick={onRetry} disabled={busy}>{busy ? 'Trying…' : 'Try again'}</Button>}
      </div>
    </div>
  )
}
