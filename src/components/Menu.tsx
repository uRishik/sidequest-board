import type { KeyboardEvent, ReactNode } from 'react'
import clsx from 'clsx'
import { Check } from 'lucide-react'
import { Popover } from 'radix-ui'

interface MenuProps {
  trigger: ReactNode
  children: ReactNode
  align?: 'start' | 'end'
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

/** Up and down walk through the options, as in a native menu. */
function walkOptions(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (!step || event.target instanceof HTMLInputElement) return
  event.preventDefault()
  const options = [...event.currentTarget.querySelectorAll<HTMLElement>('[role=radio], [role=checkbox]')]
  const next = options.indexOf(document.activeElement as HTMLElement) + step
  options.at(next % options.length)?.focus()
}

/** A small floating panel anchored to the control that opened it. */
export function Menu({ trigger, children, align = 'start', className, open, onOpenChange }: MenuProps) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          onKeyDown={walkOptions}
          className={clsx(
            'pop-in z-50 max-h-(--radix-popover-content-available-height) w-60 overflow-y-auto rounded-xl bg-card p-1.5',
            'shadow-[inset_0_0_0_1px_var(--card-rim),0_12px_32px_-6px_var(--lift)] outline-none',
            className,
          )}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

export const MenuClose = Popover.Close

interface OptionProps {
  selected: boolean
  onSelect: () => void
  children: ReactNode
  /** Several choices act like checkboxes; a single choice closes the menu. */
  multiple?: boolean
}

export function Option({ selected, onSelect, children, multiple = false }: OptionProps) {
  const button = (
    <button
      type="button"
      role={multiple ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onSelect}
      className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-field focus-visible:-outline-offset-2"
    >
      {children}
      <Check size={16} strokeWidth={2.5} className={clsx('ml-auto shrink-0', !selected && 'invisible')} aria-hidden />
    </button>
  )
  return multiple ? button : <MenuClose asChild>{button}</MenuClose>
}
