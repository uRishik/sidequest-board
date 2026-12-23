import { memo } from 'react'
import clsx from 'clsx'
import { AlignLeft, MessageCircle } from 'lucide-react'
import { PriorityDie } from '@/components/glyphs'
import { LabelChip, TokenStack } from '@/components/Token'
import { PRIORITY_NAMES, type Tag, type Task } from '@/data/types'
import { DueBadge } from '@/features/task/DueBadge'

interface TaskCardProps {
  task: Task
  members: Tag[]
  labels: Tag[]
}

/**
 * The face of a task tile. Knows nothing about dragging. It shows only what
 * stands out: a normal priority or a missing date is not news.
 */
export const TaskCard = memo(function TaskCard({ task, members, labels }: TaskCardProps) {
  const assignees = members.filter((m) => task.assigneeIds.includes(m.id))
  const chips = labels.filter((l) => task.labelIds.includes(l.id))
  const done = task.status === 'done'
  const hasDetails =
    task.priority !== 'normal' || task.due_date || task.description || task.commentCount > 0 || assignees.length > 0

  return (
    <span className="flex flex-col gap-2 p-3 text-left">
      {chips.length > 0 && (
        <span className="flex flex-wrap gap-1">
          {chips.map((label) => (
            <LabelChip key={label.id} label={label} />
          ))}
        </span>
      )}
      <span className={clsx('line-clamp-3 text-md font-medium wrap-break-word', done && 'text-ink-3')}>
        {task.title}
      </span>
      {hasDetails && (
        <span className="flex min-h-6 flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-ink-3">
          {task.priority !== 'normal' && (
            <span title={`${PRIORITY_NAMES[task.priority]} priority`}>
              <PriorityDie priority={task.priority} />
              <span className="sr-only">{PRIORITY_NAMES[task.priority]} priority</span>
            </span>
          )}
          <DueBadge task={task} />
          {task.description && (
            <span title="Has a description">
              <AlignLeft size={14} aria-hidden />
              <span className="sr-only">Has a description</span>
            </span>
          )}
          {task.commentCount > 0 && (
            <span className="flex items-center gap-1">
              <MessageCircle size={14} aria-hidden />
              {task.commentCount}
              <span className="sr-only">{task.commentCount === 1 ? 'comment' : 'comments'}</span>
            </span>
          )}
          {assignees.length > 0 && (
            <span className="ml-auto">
              <TokenStack members={assignees} />
            </span>
          )}
        </span>
      )}
    </span>
  )
})
