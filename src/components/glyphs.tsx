import type { Priority, Status } from '@/data/types'
import { PRIORITY_NAMES } from '@/data/types'

export const STATUS_TONES: Record<Status, string> = {
  todo: 'slate',
  in_progress: 'blue',
  in_review: 'plum',
  done: 'green',
}

/** Each status has its own shape as well as its own colour. */
export function StatusGlyph({ status, size = 16, className }: { status: Status; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden data-tone={STATUS_TONES[status]} className={className} style={{ flexShrink: 0 }}>
      {status === 'done' ? (
        <>
          <circle cx="8" cy="8" r="8" fill="var(--tone)" />
          <path d="m4.6 8.3 2.3 2.3 4.6-5" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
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
  normal: [[5, 11], [11, 5]],
  high: [[4.4, 11.6], [8, 8], [11.6, 4.4]],
}

/** Priority as a die face: one, two or three pips. High is the only red one. */
export function PriorityDie({ priority, size = 16 }: { priority: Priority; size?: number }) {
  const high = priority === 'high'
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={`${PRIORITY_NAMES[priority]} priority`} data-tone={high ? 'red' : 'slate'} style={{ flexShrink: 0 }}>
      <rect x="0.75" y="0.75" width="14.5" height="14.5" rx="4" fill={high ? 'var(--tone)' : 'none'} stroke="var(--tone)" strokeWidth="1.5" />
      {PIPS[priority].map(([cx, cy]) => (
        <circle key={`${cx}`} cx={cx} cy={cy} r="1.6" fill={high ? '#fff' : 'var(--tone)'} />
      ))}
    </svg>
  )
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ flexShrink: 0 }}>
      <rect x="2" y="5" width="28" height="26" rx="7" fill="#c48a00" />
      <rect x="2" y="1" width="28" height="26" rx="7" fill="#ffc933" />
      <path d="M10 22V7M10 16c0-4 3-5 6-5h5" fill="none" stroke="#1c2340" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="11" r="2.6" fill="#1c2340" />
    </svg>
  )
}
