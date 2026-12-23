import clsx from 'clsx'
import type { Priority, Status } from '@/data/types'

export const STATUS_TONES: Record<Status, string> = {
  todo: 'yellow',
  in_progress: 'blue',
  in_review: 'pink',
  done: 'green',
}

/** Each status has its own shape as well as its own colour. */
export function StatusGlyph({ status, size = 16, className }: { status: Status; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      data-tone={STATUS_TONES[status]}
      className={clsx('glyph', className)}
      style={{ flexShrink: 0 }}
    >
      {status === 'done' ? (
        <>
          <circle cx="8" cy="8" r="8" fill="var(--tone)" />
          <path
            d="m4.6 8.3 2.3 2.3 4.6-5"
            stroke="var(--check, #fff)"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <circle cx="8" cy="8" r="6.9" stroke="var(--tone)" strokeWidth="2.2" />
          {status === 'in_progress' && <path d="M8 4a4 4 0 0 1 0 8Z" fill="var(--tone)" />}
          {status === 'in_review' && <circle cx="8" cy="8" r="2.9" fill="var(--tone)" />}
        </>
      )}
    </svg>
  )
}

const PIPS: Record<Priority, [number, number][]> = {
  low: [[8, 8]],
  normal: [
    [5, 11],
    [11, 5],
  ],
  high: [
    [4.4, 11.6],
    [8, 8],
    [11.6, 4.4],
  ],
}

/**
 * Priority as a die face: one, two or three pips. High is solid. It is never
 * red, because red on this board means late. Always shown next to its name.
 */
export function PriorityDie({ priority, size = 16 }: { priority: Priority; size?: number }) {
  const high = priority === 'high'
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden style={{ flexShrink: 0 }}>
      <rect
        x="0.75"
        y="0.75"
        width="14.5"
        height="14.5"
        rx="4"
        fill={high ? 'var(--ink)' : 'none'}
        stroke={high ? 'var(--ink)' : 'var(--ink-3)'}
        strokeWidth="1.5"
      />
      {PIPS[priority].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="1.6" fill={high ? 'var(--card)' : 'var(--ink-3)'} />
      ))}
    </svg>
  )
}

/** An S that is also a route: a piece at one end, where it is going at the other. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ flexShrink: 0 }}>
      <rect x="2" y="5" width="28" height="26" rx="7" fill="var(--logo-edge, #c78a00)" />
      <rect x="2" y="1" width="28" height="26" rx="7" fill="var(--logo, #ffc21f)" />
      <path
        d="M20.5 7.5h-6a3.25 3.25 0 0 0 0 6.5h3a3.25 3.25 0 0 1 0 6.5h-6"
        fill="none"
        stroke="var(--logo-ink, #15123a)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="21.5" cy="7.5" r="3" fill="var(--logo-ink, #15123a)" />
    </svg>
  )
}
