import { Button } from './Button'

/** A whole-screen problem: what happened, what to do, one button. */
export function Trouble({
  title,
  detail,
  onRetry,
  busy,
}: {
  title: string
  detail: string
  onRetry?: () => void
  busy?: boolean
}) {
  return (
    <div className="grid min-h-0 flex-1 place-items-center p-5">
      <div role="alert" className="tile w-full max-w-md rounded-2xl p-7">
        <h2 className="poster-type text-xl">{title}</h2>
        <p className="mt-1.5 text-ink-3">{detail}</p>
        {onRetry && (
          <Button variant="primary" className="mt-6" onClick={onRetry} disabled={busy}>
            {busy ? 'Trying…' : 'Try again'}
          </Button>
        )}
      </div>
    </div>
  )
}
