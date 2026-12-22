import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { IconButton } from '@/components/Button'
import { focusDialog } from '@/lib/keyboard'

const SHORTCUTS: [string, string[]][] = [
  ['New task', ['N']],
  ['Search', ['/']],
  ['Go to another task', ['Arrow keys']],
  ['Move the task', ['Shift', 'Arrow keys']],
  ['Open the task', ['Enter']],
  ['Close', ['Esc']],
  ['Go to the last message, to undo', ['Alt', 'T']],
  ['Show this list', ['?']],
]

export function Shortcuts() {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay-in fixed inset-0 z-30 bg-(--scrim)" />
      <div className="pointer-events-none fixed inset-0 z-40 grid place-items-center p-4">
        <Dialog.Content aria-describedby={undefined} onOpenAutoFocus={focusDialog} className="dialog-in pointer-events-auto max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-card pb-3 shadow-[0_24px_56px_-12px_var(--lift)] outline-none">
          <header className="flex items-center justify-between pt-4 pr-3 pb-1 pl-5">
            <Dialog.Title className="text-lg font-semibold">Keyboard shortcuts</Dialog.Title>
            <Dialog.Close asChild><IconButton label="Close"><X size={19} /></IconButton></Dialog.Close>
          </header>
          <dl className="px-5">
            {SHORTCUTS.map(([does, keys]) => (
              <div key={does} className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-0">
                <dt>{does}</dt>
                <dd className="flex shrink-0 gap-1">
                  {keys.map((key) => <kbd key={key} className="rounded-md bg-field px-2 py-0.5 font-sans text-sm font-medium text-ink-2">{key}</kbd>)}
                </dd>
              </div>
            ))}
          </dl>
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  )
}
