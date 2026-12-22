import { useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Button, IconButton } from '@/components/Button'
import { useCreateTask } from '@/data/hooks'
import type { NewTask, Status, Task } from '@/data/types'
import { groupByStatus, topPosition } from '@/lib/ordering'
import { DueField, PriorityField, StatusField, TagField } from './fields'

const toggled = (ids: string[], id: string, on: boolean) =>
  on ? [...ids, id] : ids.filter((other) => other !== id)

interface NewTaskDialogProps {
  status: Status
  /** Carried over from the quick field, if that is where it started. */
  title: string
  tasks: Task[]
  onCreated: (task: NewTask) => void
  onClose: () => void
}

export function NewTaskDialog({ status, title: startTitle, tasks, onCreated, onClose }: NewTaskDialogProps) {
  const create = useCreateTask()
  const titleInput = useRef<HTMLInputElement>(null)
  const [missingTitle, setMissingTitle] = useState(false)
  const [draft, setDraft] = useState<Omit<NewTask, 'id' | 'position'>>({
    title: startTitle,
    description: '',
    status,
    priority: 'normal',
    due_date: null,
    assigneeIds: [],
    labelIds: [],
  })
  const set = (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch }))

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const title = draft.title.trim()
    if (!title) {
      setMissingTitle(true)
      titleInput.current?.focus()
      return
    }
    const position = topPosition(groupByStatus(tasks)[draft.status])
    const task = { ...draft, title, id: crypto.randomUUID(), position }
    create(task)
    onCreated(task)
    onClose()
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay-in fixed inset-0 z-30 bg-(--scrim)" />
      <div className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center sm:items-start sm:p-4 sm:pt-[14vh]">
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            titleInput.current?.focus()
          }}
          className="dialog-in pointer-events-auto max-h-full w-full overflow-y-auto rounded-t-2xl bg-card shadow-[0_24px_56px_-12px_var(--lift)] sm:max-w-[600px] sm:rounded-2xl"
        >
          <form onSubmit={submit}>
            <header className="flex items-center justify-between pt-4 pr-3 pl-5">
              <Dialog.Title className="text-base font-semibold text-ink-3">New task</Dialog.Title>
              <Dialog.Close asChild>
                <IconButton label="Close">
                  <X size={19} />
                </IconButton>
              </Dialog.Close>
            </header>

            <div className="px-5 pt-1">
              <input
                ref={titleInput}
                value={draft.title}
                onChange={(e) => {
                  set({ title: e.target.value })
                  setMissingTitle(false)
                }}
                maxLength={200}
                placeholder="What needs doing?"
                aria-label="Title"
                aria-invalid={missingTitle}
                aria-describedby={missingTitle ? 'title-problem' : undefined}
                className="w-full bg-transparent py-1 text-xl font-semibold outline-none"
              />
              {missingTitle && (
                <p id="title-problem" role="alert" data-tone="red" className="pb-1 text-sm text-tone-text">
                  Give the task a title first.
                </p>
              )}
              <textarea
                value={draft.description}
                onChange={(e) => set({ description: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit()
                }}
                maxLength={10000}
                placeholder="Add details or links"
                aria-label="Description"
                className="mt-1 block field-sizing-content max-h-60 min-h-20 w-full bg-transparent outline-none max-sm:text-[16px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 px-4 pt-2 pb-4">
              <StatusField value={draft.status} onChange={(next) => set({ status: next })} />
              <PriorityField value={draft.priority} onChange={(priority) => set({ priority })} />
              <DueField task={draft} onChange={(due_date) => set({ due_date })} />
              <TagField
                table="members"
                selected={draft.assigneeIds}
                onToggle={(id, on) => setDraft((d) => ({ ...d, assigneeIds: toggled(d.assigneeIds, id, on) }))}
              />
              <TagField
                table="labels"
                selected={draft.labelIds}
                onToggle={(id, on) => setDraft((d) => ({ ...d, labelIds: toggled(d.labelIds, id, on) }))}
              />
            </div>

            <footer className="flex justify-end gap-2 border-t border-line px-5 pt-3 pb-4">
              <Dialog.Close asChild>
                <Button variant="ghost">Cancel</Button>
              </Dialog.Close>
              <Button type="submit" variant="primary">
                Create task
              </Button>
            </footer>
          </form>
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  )
}
