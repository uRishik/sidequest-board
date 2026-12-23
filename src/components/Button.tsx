import type { ComponentProps, ReactNode } from 'react'
import clsx from 'clsx'
import { Tooltip } from 'radix-ui'

const VARIANTS = {
  primary: 'btn-primary font-semibold',
  soft: 'bg-field text-ink hover:bg-line/60 font-medium',
  ghost: 'text-ink-2 hover:bg-ink/8 hover:text-ink font-medium',
  danger: 'bg-tone text-[#fff] hover:brightness-110 font-semibold',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'soft', className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      data-tone={variant === 'danger' ? 'red' : undefined}
      className={clsx(
        'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-3.5 text-base whitespace-nowrap',
        'transition-colors disabled:cursor-not-allowed',
        variant !== 'primary' && 'disabled:opacity-55',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}

interface IconButtonProps extends ComponentProps<'button'> {
  /** Read by screen readers and shown on hover. */
  label: string
  /** The key that does the same, shown with the label. */
  shortcut?: string
  children: ReactNode
}

export function IconButton({ label, shortcut, className, children, ...props }: IconButtonProps) {
  return (
    <Tip text={label} shortcut={shortcut}>
      <button
        type="button"
        aria-label={label}
        aria-keyshortcuts={shortcut?.toLowerCase()}
        className={clsx(
          'grid size-8 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-ink/8 hover:text-ink disabled:pointer-events-none disabled:opacity-55',
          className,
        )}
        {...props}
      >
        {children}
      </button>
    </Tip>
  )
}

export function Tip({ text, shortcut, children }: { text: string; shortcut?: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          collisionPadding={8}
          className="pop-in z-60 flex items-center gap-1.5 rounded-md bg-ink px-2 py-1 text-xs font-medium text-table"
        >
          {text}
          {shortcut && (
            <kbd aria-hidden className="rounded-sm bg-table/20 px-1 font-sans">
              {shortcut}
            </kbd>
          )}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
