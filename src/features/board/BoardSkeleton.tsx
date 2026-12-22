import { STATUS_TONES, StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES } from '@/data/types'

const GHOST_HEIGHTS = [[92, 116, 72], [116, 92], [92, 72], [72, 92, 72]]

export function BoardSkeleton() {
  return (
    <output aria-label="Loading your board" className="flex min-h-0 flex-1 items-start gap-3 overflow-hidden px-4 pb-4 max-md:px-[8vw] md:gap-4 md:px-6 md:pb-6">
      {STATUSES.map((status, column) => (
        <div key={status} data-tone={STATUS_TONES[status]} className="tray flex flex-1 flex-col gap-3 px-2.5 pt-3 pb-4 max-md:w-[84vw] max-md:flex-none">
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
