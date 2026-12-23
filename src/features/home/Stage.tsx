import { useState, type ReactNode } from 'react'
import clsx from 'clsx'
import type { Ground } from '@/features/cast/moods'

interface StageProps {
  paper: Ground
  className?: string
  children: ReactNode
}

/**
 * A full screen of one colour. When the colour changes, the new one spreads
 * from behind the face until it covers everything. In the dark theme it stops
 * as a disc, like a spotlight.
 */
export function Stage({ paper, className, children }: StageProps) {
  const [sheets, setSheets] = useState([{ paper, n: 0 }])
  const top = sheets.at(-1)!
  if (top.paper !== paper) setSheets([top, { paper, n: top.n + 1 }])

  return (
    <div data-paper={paper} className={clsx('stage', className)}>
      <div aria-hidden className="sheets">
        {sheets.map((sheet) => (
          <i key={sheet.n} data-paper={sheet.paper} data-first={sheet.n === 0} />
        ))}
      </div>
      {children}
    </div>
  )
}
