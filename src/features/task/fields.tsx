import type { ComponentProps, ReactNode } from 'react'
import clsx from 'clsx'
import { CalendarDays, Plus, X } from 'lucide-react'
import { PriorityDie, STATUS_TONES, StatusGlyph } from '@/components/glyphs'
import { Menu, MenuClose, Option } from '@/components/Menu'
import { PRIORITIES, PRIORITY_NAMES, STATUSES, STATUS_NAMES, type Priority, type Status, type Task } from '@/data/types'
import type { TagTable } from '@/data/api'
import { longDate, quickDates, urgencyOf } from '@/lib/dates'
import { useToday } from '@/lib/useToday'
import { DueBadge } from './DueBadge'
import { TagPicker, TagView, useTags } from './TagPicker'

function FieldButton({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={clsx('inline-flex min-h-8 max-w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-field data-[state=open]:bg-field', className)}
      {...props}
    />
  )
}

const Hint = ({ children }: { children: ReactNode }) => <span className="text-ink-3">{children}</span>

export function StatusField({ value, onChange }: { value: Status; onChange: (status: Status) => void }) {
  return (
    <Menu
      className="w-48"
      trigger={
        <button
          type="button"
          aria-label={`Status: ${STATUS_NAMES[value]}`}
          data-tone={STATUS_TONES[value]}
          className="inline-flex h-8 items-center gap-2 rounded-lg bg-tone-soft px-2.5 font-medium text-tone-text hover:brightness-97"
        >
          <StatusGlyph status={value} />
          {STATUS_NAMES[value]}
        </button>
      }
    >
      <div role="radiogroup" aria-label="Status">
        {STATUSES.map((status) => (
          <Option key={status} selected={status === value} onSelect={() => onChange(status)}>
            <StatusGlyph status={status} />
            {STATUS_NAMES[status]}
          </Option>
        ))}
      </div>
    </Menu>
  )
}

export function PriorityField({ value, onChange }: { value: Priority; onChange: (priority: Priority) => void }) {
  return (
    <Menu
      className="w-44"
      trigger={
        <FieldButton aria-label={`Priority: ${PRIORITY_NAMES[value]}`}>
          <PriorityDie priority={value} />
          {PRIORITY_NAMES[value]}
        </FieldButton>
      }
    >
      <div role="radiogroup" aria-label="Priority">
        {PRIORITIES.toReversed().map((priority) => (
          <Option key={priority} selected={priority === value} onSelect={() => onChange(priority)}>
            <PriorityDie priority={priority} />
            {PRIORITY_NAMES[priority]}
          </Option>
        ))}
      </div>
    </Menu>
  )
}

interface DueFieldProps {
  task: Pick<Task, 'due_date' | 'status'>
  onChange: (date: string | null) => void
}

export function DueField({ task, onChange }: DueFieldProps) {
  const today = useToday()
  const value = task.due_date
  const urgent = (urgencyOf(task, today) ?? 'later') !== 'later'
  return (
    <Menu
      className="w-56"
      trigger={
        <FieldButton aria-label={value ? `Due date: ${longDate(value)}` : 'Set a due date'}>
          {value ? (
            <>
              {urgent ? <DueBadge task={task} /> : <CalendarDays size={16} aria-hidden className="text-ink-3" />}
              <span className={clsx(urgent && 'text-ink-3')}>{longDate(value)}</span>
            </>
          ) : (
            <Hint>
              <span className="flex items-center gap-2"><CalendarDays size={16} aria-hidden /> No due date</span>
            </Hint>
          )}
        </FieldButton>
      }
    >
      <div role="radiogroup" aria-label="Due date">
        {quickDates(today).map((option) => (
          <Option key={option.label} selected={option.value === value} onSelect={() => onChange(option.value)}>{option.label}</Option>
        ))}
      </div>
      <div className="mt-1.5 flex flex-col gap-1.5 border-t border-line p-1 pt-2.5">
        <input
          type="date"
          aria-label="Pick a date"
          value={value ?? ''}
          onChange={(e) => {
            // Browsers report half-typed years such as 0002; wait for a real one.
            const next = e.target.value
            if (next >= '1900' && next.length === 10) onChange(next)
          }}
          className="h-9 w-full rounded-lg bg-field px-2.5 max-sm:text-[16px]"
        />
        {value && (
          <MenuClose asChild>
            <button type="button" onClick={() => onChange(null)} className="flex h-9 items-center gap-2 rounded-lg px-2 text-ink-2 hover:bg-field">
              <X size={16} aria-hidden /> Remove due date
            </button>
          </MenuClose>
        )}
      </div>
    </Menu>
  )
}

interface TagFieldProps {
  table: TagTable
  selected: string[]
  onToggle: (id: string, on: boolean) => void
}

export function TagField({ table, selected, onToggle }: TagFieldProps) {
  const chosen = useTags(table).filter((tag) => selected.includes(tag.id))
  const people = table === 'members'
  return (
    <Menu
      className="w-64"
      trigger={
        <FieldButton aria-label={`${people ? 'Assignees' : 'Labels'}: ${chosen.map((t) => t.name).join(', ') || 'none'}`} className="flex-wrap py-1">
          {chosen.map((tag) => (
            <span key={tag.id} className="flex max-w-full items-center gap-1.5"><TagView table={table} tag={tag} /></span>
          ))}
          {chosen.length === 0 && (
            <Hint>
              <span className="flex items-center gap-2"><Plus size={16} aria-hidden /> {people ? 'Assign someone' : 'Add labels'}</span>
            </Hint>
          )}
        </FieldButton>
      }
    >
      <TagPicker table={table} selected={selected} onToggle={onToggle} />
    </Menu>
  )
}
