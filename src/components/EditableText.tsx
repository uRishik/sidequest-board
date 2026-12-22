import { useEffect, useRef, useState, type ComponentProps } from 'react'

interface EditableTextProps extends Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> {
  value: string
  onCommit: (next: string) => void
  /** Going blank restores the saved text instead of saving nothing. */
  required?: boolean
  /** Enter saves; otherwise it adds a line. */
  singleLine?: boolean
}

/**
 * Text that is edited in place. It saves when the field loses focus or
 * disappears, rather than on every key, so the activity log gets one entry per
 * edit and closing the panel never loses what was typed.
 */
export function EditableText({ value, onCommit, required, singleLine, ...props }: EditableTextProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const latest = useRef(() => {})

  function commit() {
    if (draft === null) return
    const next = singleLine ? draft.replace(/\s+/g, ' ').trim() : draft.trimEnd()
    setDraft(null)
    if (next !== value && !(required && next === '')) onCommit(next)
  }

  // Lets the listener below, set up once, always save the newest draft.
  useEffect(() => {
    latest.current = commit
  })

  useEffect(() => {
    const save = () => latest.current()
    // Capture runs this before the check for unsaved changes.
    window.addEventListener('beforeunload', save, { capture: true })
    window.addEventListener('pagehide', save) // the only one iPhones send
    return () => {
      window.removeEventListener('beforeunload', save, { capture: true })
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [])

  return (
    <textarea
      rows={1}
      {...props}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        const submit = e.key === 'Enter' && (singleLine || e.metaKey || e.ctrlKey)
        if (submit && !e.nativeEvent.isComposing) {
          e.preventDefault()
          e.currentTarget.blur()
        }
        if (e.key === 'Escape' && draft !== null) {
          // First Escape drops the edit; the next one closes the panel.
          e.stopPropagation()
          setDraft(null)
        }
      }}
    />
  )
}
