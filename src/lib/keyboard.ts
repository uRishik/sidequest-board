/**
 * Focuses a dialog itself when it opens, not its first button. Otherwise the
 * close button would greet people with its tooltip.
 */
export function focusDialog(event: Event): void {
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).focus()
}

/** True when a key press belongs to a text field or an open dialog. */
export function isTyping(event: KeyboardEvent): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey) return true
  const target = event.target as HTMLElement
  return (
    target.matches('input, textarea, select, [contenteditable]') ||
    document.querySelector('[role=dialog], [role=alertdialog]') !== null
  )
}
