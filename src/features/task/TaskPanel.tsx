import type { ReactNode } from 'react'
import { Trash2, X } from 'lucide-react'
import { Dialog, Tabs } from 'radix-ui'
import { IconButton } from '@/components/Button'
import { EditableText } from '@/components/EditableText'
import { LinkList } from '@/components/Links'
import { useDeleteTask, useMoveTask, useToggleTag, useUpdateTask } from '@/data/hooks'
import type { Status, Task, TaskPatch } from '@/data/types'
import { fullTime } from '@/lib/dates'
import { focusDialog } from '@/lib/keyboard'
import { groupByStatus, topPosition } from '@/lib/ordering'
import { ActivityList } from './ActivityList'
import { Comments } from './Comments'
import { DueField, PriorityField, StatusField, TagField } from './fields'

interface TaskPanelProps {
  task: Task
  tasks: Task[]
  onClose: () => void
}

/** Everything about one task. Changes save as they are made. */
export function TaskPanel({ task, tasks, onClose }: TaskPanelProps) {
  const update = useUpdateTask()
  const move = useMoveTask()
  const remove = useDeleteTask()
  const toggleMember = useToggleTag('members')
  const toggleLabel = useToggleTag('labels')
  const save = (patch: TaskPatch) => update({ id: task.id, patch })

  function changeStatus(status: Status) {
    if (status === task.status) return
    const position = topPosition(groupByStatus(tasks)[status])
    move({ id: task.id, patch: { status, position }, others: [] })
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay-in fixed inset-0 z-30 bg-(--scrim)" />
      <Dialog.Content
        aria-describedby={undefined}
        onPointerDownOutside={(e) => {
          // Pressing Undo in a message is not a click beside the panel.
          if ((e.target as HTMLElement).closest('[data-sonner-toaster]')) e.preventDefault()
        }}
        onOpenAutoFocus={focusDialog}
        className="panel-in fixed inset-y-0 right-0 z-40 flex w-full flex-col bg-card outline-none sm:w-[500px] sm:shadow-[-24px_0_48px_-16px_var(--lift)]"
      >
        <Dialog.Title className="sr-only">{task.title}</Dialog.Title>
        <header className="flex items-center gap-1 px-5 pt-4 pb-2">
          <StatusField value={task.status} onChange={changeStatus} />
          <span className="flex-1" />
          <IconButton
            label="Delete task"
            onClick={() => {
              remove(task)
              onClose()
            }}
          >
            <Trash2 size={17} />
          </IconButton>
          <Dialog.Close asChild>
            <IconButton label="Close">
              <X size={19} />
            </IconButton>
          </Dialog.Close>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8">
          <EditableText
            value={task.title}
            onCommit={(title) => save({ title })}
            required
            singleLine
            maxLength={200}
            aria-label="Title"
            className="-mx-2 block field-sizing-content w-[calc(100%+16px)] rounded-lg px-2 py-1.5 text-xl font-semibold hover:bg-field focus:bg-field"
          />

          <dl className="mt-3 grid grid-cols-[92px_1fr] items-start gap-y-1">
            <Row name="Priority">
              <PriorityField value={task.priority} onChange={(priority) => save({ priority })} />
            </Row>
            <Row name="Due date">
              <DueField task={task} onChange={(due_date) => save({ due_date })} />
            </Row>
            <Row name="Assignees">
              <TagField
                table="members"
                selected={task.assigneeIds}
                onToggle={(tagId, on) => toggleMember({ taskId: task.id, tagId, on })}
              />
            </Row>
            <Row name="Labels">
              <TagField
                table="labels"
                selected={task.labelIds}
                onToggle={(tagId, on) => toggleLabel({ taskId: task.id, tagId, on })}
              />
            </Row>
          </dl>

          <h3 className="mt-6 mb-1 font-semibold">Description</h3>
          <EditableText
            value={task.description}
            onCommit={(description) => save({ description })}
            maxLength={10000}
            placeholder="Add details or links"
            aria-label="Description"
            className="-mx-2 block field-sizing-content min-h-20 w-[calc(100%+16px)] rounded-lg px-2 py-1.5 hover:bg-field focus:bg-field max-sm:text-[16px]"
          />
          <LinkList text={task.description} />

          <Tabs.Root defaultValue="comments" className="mt-7">
            <Tabs.List aria-label="Comments and activity" className="mb-4 flex gap-5 border-b border-line">
              <Tab value="comments">
                Comments <span className="font-normal text-ink-3 tabular-nums">{task.commentCount}</span>
              </Tab>
              <Tab value="activity">Activity</Tab>
            </Tabs.List>
            <Tabs.Content value="comments">
              <Comments taskId={task.id} />
            </Tabs.Content>
            <Tabs.Content value="activity">
              <ActivityList taskId={task.id} />
            </Tabs.Content>
          </Tabs.Root>
        </div>

        <footer className="border-t border-line px-5 py-2.5 text-xs text-ink-3">
          Created {fullTime(task.created_at)}
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  )
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <dt className="leading-8 text-ink-3">{name}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  )
}

function Tab({ value, children }: { value: string; children: ReactNode }) {
  return (
    <Tabs.Trigger
      value={value}
      className="-mb-px flex h-9 items-center gap-1.5 border-b-2 border-transparent font-semibold text-ink-3 hover:text-ink data-[state=active]:border-ink data-[state=active]:text-ink"
    >
      {children}
    </Tabs.Trigger>
  )
}
