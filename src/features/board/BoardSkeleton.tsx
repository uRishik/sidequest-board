import { StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES } from '@/data/types'
import { STATUS_PAPER } from '@/features/cast/moods'

const GHOST_HEIGHTS = [
  [92, 116, 72],
  [116, 92],
  [92, 72],
  [72, 92, 72],
]

export function BoardSkeleton() {
  return (
    <output
      aria-label="Loading your board"
      className="flex min-h-0 flex-1 items-start gap-3 overflow-hidden px-4 pb-4 max-md:px-[8vw] md:gap-4 md:px-6 md:pb-6"
    >
      {STATUSES.map((status, column) => (
        <div
          key={status}
          data-paper={STATUS_PAPER[status]}
          className="tray flex flex-1 flex-col gap-3 pb-4 max-md:w-[84vw] max-md:flex-none"
        >
          <div className="column-head poster-type text-md">
            <StatusGlyph status={status} size={17} /> {STATUS_NAMES[status]}
          </div>
          {GHOST_HEIGHTS[column]!.map((height, i) => (
            <div key={i} className="tile ghost mx-2.5" style={{ height, animationDelay: `${(column + i) * 120}ms` }} />
          ))}
        </div>
      ))}
    </output>
  )
}
