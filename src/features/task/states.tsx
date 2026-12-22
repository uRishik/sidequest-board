import { Button } from '@/components/Button'

export function LoadingLines() {
  return (
    <output aria-label="Loading" className="flex flex-col gap-2.5 py-1">
      {['w-3/5', 'w-4/5', 'w-2/5'].map((width) => (
        <span key={width} className={`ghost h-4 rounded bg-field ${width}`} />
      ))}
    </output>
  )
}

export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-field py-2 pr-2 pl-3">
      {what} could not be loaded.
      <Button variant="ghost" className="h-8" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
