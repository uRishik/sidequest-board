import { useEffect, useState, type RefObject } from 'react'
import clsx from 'clsx'
import { StatusGlyph } from '@/components/glyphs'
import { STATUSES, STATUS_NAMES, type Status } from '@/data/types'

interface ColumnTabsProps {
  scroller: RefObject<HTMLDivElement | null>
  counts: Record<Status, string[]>
}

/** Phones show one column at a time; this shows which, and jumps between them. */
export function ColumnTabs({ scroller, counts }: ColumnTabsProps) {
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
    <nav aria-label="Columns" className="grid shrink-0 grid-cols-4 gap-1 px-4 pb-3 md:hidden">
      {STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-label={`${STATUS_NAMES[status]}, ${counts[status].length} tasks`}
          aria-current={status === current}
          onClick={() => scroller.current?.querySelector(`[data-column="${status}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })}
          className={clsx('flex h-10 items-center justify-center gap-1.5 rounded-lg font-medium', status === current ? 'bg-card text-ink' : 'text-ink-2')}
        >
          <StatusGlyph status={status} />
          <span className="tabular-nums">{counts[status].length}</span>
        </button>
      ))}
    </nav>
  )
}
