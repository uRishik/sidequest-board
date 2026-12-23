import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { Paper } from '@/features/cast/moods'
import { IconButton } from './Button'

/** The coloured top of a dialog: what it is on the left, the way out on the right. */
export function WindowHead({ paper, title, children }: { paper: Paper; title?: string; children?: ReactNode }) {
  return (
    <header data-paper={paper} className="window-head">
      {title && <Dialog.Title className="poster-type mr-auto text-xl">{title}</Dialog.Title>}
      {children}
      <Dialog.Close asChild>
        <IconButton label="Close">
          <X size={20} strokeWidth={2.4} />
        </IconButton>
      </Dialog.Close>
    </header>
  )
}
