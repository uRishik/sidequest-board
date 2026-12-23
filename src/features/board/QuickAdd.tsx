import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/Button'
import { STATUS_NAMES, type Status } from '@/data/types'

interface QuickAddProps {
  status: Status
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (title: string) => void
  /** Carries the title over to the full form. */
  onDetails: (title: string) => void
}

/** Write a title, press Enter, write the next one. The field stays open. */
export function QuickAdd({ status, open, onOpenChange, onAdd, onDetails }: QuickAddProps) {
  const [title, setTitle] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const opener = useRef<HTMLButtonElement>(null)

  function add() {
    const text = title.replace(/\s+/g, ' ').trim()
    if (text) onAdd(text)
    setTitle('')
    return text !== ''
  }

  function close() {
    setTitle('')
    onOpenChange(false)
    requestAnimationFrame(() => opener.current?.focus())
  }

  if (!open) {
    return (
      <button
        ref={opener}
        type="button"
        onClick={() => onOpenChange(true)}
        className="mx-1.5 mb-1.5 flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-2.5 font-medium text-ink-2 hover:bg-ink/8 hover:text-ink"
      >
        <Plus size={17} strokeWidth={2.25} aria-hidden /> Add a task
        <span className="sr-only"> to {STATUS_NAMES[status]}</span>
      </button>
    )
  }

  // Pressing a button must not take focus from the field: on phones that would
  // close the keyboard between two tasks.
  const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault()

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        add()
        field.current?.focus()
      }}
      className="tile mx-2.5 mb-3.5 shrink-0 p-2.5 focus-within:outline-2 focus-within:outline-focus"
    >
      <textarea
        ref={field}
        // The person just asked for this field, so taking them to it is expected.
        // oxlint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        rows={1}
        value={title}
        maxLength={200}
        placeholder="What needs doing?"
        aria-label={`Title of the new task in ${STATUS_NAMES[status]}`}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={(event) => {
          if (event.currentTarget.form!.contains(event.relatedTarget)) return
          add() // clicking away keeps what was typed
          onOpenChange(false)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') return close()
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          if (!add()) close()
        }}
        className="block field-sizing-content max-h-32 w-full bg-transparent px-0.5 text-md font-medium outline-none max-sm:text-[16px]"
      />
      <div className="mt-2 flex items-center gap-1">
        <Button type="submit" variant="primary" className="h-8 px-3" onMouseDown={keepFocus}>
          Add
        </Button>
        <Button
          variant="ghost"
          className="h-8 px-2.5"
          onMouseDown={keepFocus}
          onClick={() => {
            onDetails(title.trim())
            setTitle('')
            onOpenChange(false)
          }}
        >
          Add details
        </Button>
      </div>
    </form>
  )
}
