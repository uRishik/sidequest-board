import { useEffect, useState, type RefObject } from 'react'
import clsx from 'clsx'
import { StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES, type Status } from '@/data/types'
import { STATUS_PAPER } from '@/features/cast/moods'

interface ColumnTabsProps {
  scroller: RefObject<HTMLDivElement | null>
}

/** Phones show one column at a time; this shows which, and jumps between them. */
export function ColumnTabs({ scroller }: ColumnTabsProps) {
  const [current, setCurrent] = useState<Status>('todo')

  useEffect(() => {
    const root = scroller.current
    if (!root) return
    const observer = new IntersectionObserver(
      (entries) => {
        const shown = entries.find((e) => e.isIntersecting)
        if (shown) setCurrent((shown.target as HTMLElement).dataset.column as Status)
      },
      { root, threshold: 0.6 },
    )
    for (const column of root.querySelectorAll('[data-column]')) observer.observe(column)
    return () => observer.disconnect()
  }, [scroller])

  return (
    <nav aria-label="Columns" className="flex shrink-0 justify-between px-3 pb-2 md:hidden">
      {STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-current={status === current}
          data-paper={status === current ? STATUS_PAPER[status] : undefined}
          onClick={() =>
            scroller.current
              ?.querySelector(`[data-column="${status}"]`)
              ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
          }
          className={clsx(
            'flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap',
            status === current ? 'tab-now' : 'text-ink-2',
          )}
        >
          <StatusGlyph status={status} size={13} className="max-[359px]:hidden" />
          {STATUS_NAMES[status]}
        </button>
      ))}
    </nav>
  )
}
