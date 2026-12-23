import { useEffect, useRef, type ReactNode } from 'react'
import clsx from 'clsx'
import { ChevronDown, Search, Settings2, UserRoundX, X } from 'lucide-react'
import { Button } from '@/components/Button'
import { PriorityDie } from '@/components/glyphs'
import { Menu, MenuClose, Option } from '@/components/Menu'
import { TagView } from '@/components/Token'
import { PRIORITIES, PRIORITY_NAMES, type Tag } from '@/data/types'
import { isTyping } from '@/lib/keyboard'
import { isFiltering, UNASSIGNED, type Filters } from './filters'

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item])

interface FilterBarProps {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  onClear: () => void
  members: Tag[]
  labels: Tag[]
  shown: number
  onManageLabels: () => void
  /** Small screens keep the bar folded away until it is asked for. */
  open: boolean
}

export function FilterBar({
  filters,
  onChange,
  onClear,
  members,
  labels,
  shown,
  onManageLabels,
  open,
}: FilterBarProps) {
  const search = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || isTyping(event)) return
      event.preventDefault()
      search.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  return (
    <search
      className={clsx(
        'flex flex-wrap items-center gap-2 px-4 pb-2 md:px-6 md:pb-4 short:pb-2',
        !open && 'max-md:hidden short:hidden',
      )}
    >
      <label className="flex h-9 w-full items-center gap-2 rounded-[9px] bg-card px-3 text-ink-3 focus-within:outline-2 focus-within:outline-focus sm:w-64">
        <Search size={16} aria-hidden />
        <input
          ref={search}
          value={filters.query}
          onChange={(e) => onChange({ query: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return
            onChange({ query: '' })
            e.currentTarget.blur()
          }}
          placeholder="Search tasks"
          aria-label="Search tasks by title"
          aria-keyshortcuts="/"
          className="min-w-0 flex-1 bg-transparent text-ink outline-none max-sm:text-[16px]"
        />
        {!filters.query && (
          <kbd className="rounded bg-field px-1.5 font-sans text-xs leading-5 pointer-coarse:hidden">/</kbd>
        )}
      </label>

      {/* One swipeable row on phones; part of the bar itself on wider screens. */}
      <div className="flex items-center gap-1 max-sm:-mx-4 max-sm:w-[calc(100%+32px)] max-sm:overflow-x-auto max-sm:px-2.5 max-sm:py-0.5 max-sm:[scrollbar-width:none] sm:contents">
        <FilterMenu name="Priority" count={filters.priorities.length}>
          {PRIORITIES.toReversed().map((priority) => (
            <Option
              key={priority}
              multiple
              selected={filters.priorities.includes(priority)}
              onSelect={() => onChange({ priorities: toggle(filters.priorities, priority) })}
            >
              <PriorityDie priority={priority} /> {PRIORITY_NAMES[priority]}
            </Option>
          ))}
        </FilterMenu>

        <FilterMenu name="Assignee" count={filters.assignees.length}>
          {members.map((member) => (
            <Option
              key={member.id}
              multiple
              selected={filters.assignees.includes(member.id)}
              onSelect={() => onChange({ assignees: toggle(filters.assignees, member.id) })}
            >
              <TagView table="members" tag={member} />
            </Option>
          ))}
          <Option
            multiple
            selected={filters.assignees.includes(UNASSIGNED)}
            onSelect={() => onChange({ assignees: toggle(filters.assignees, UNASSIGNED) })}
          >
            <span className="grid size-6 place-items-center text-ink-3">
              <UserRoundX size={16} aria-hidden />
            </span>{' '}
            Nobody
          </Option>
        </FilterMenu>

        <FilterMenu name="Label" count={filters.labels.length}>
          {labels.map((label) => (
            <Option
              key={label.id}
              multiple
              selected={filters.labels.includes(label.id)}
              onSelect={() => onChange({ labels: toggle(filters.labels, label.id) })}
            >
              <TagView table="labels" tag={label} />
            </Option>
          ))}
          {labels.length === 0 && <p className="px-2 py-2 text-sm text-ink-3">No labels yet.</p>}
          <div className="mt-1.5 border-t border-line pt-1.5">
            <MenuClose asChild>
              <button
                type="button"
                onClick={onManageLabels}
                className="flex h-9 w-full items-center gap-2 rounded-lg px-2 text-ink-2 hover:bg-field"
              >
                <Settings2 size={16} aria-hidden /> Manage labels
              </button>
            </MenuClose>
          </div>
        </FilterMenu>

        <button
          type="button"
          aria-pressed={filters.due === 'soon'}
          onClick={() => onChange({ due: filters.due === 'soon' ? null : 'soon' })}
          className={chip(filters.due === 'soon')}
        >
          Due soon
        </button>

        {isFiltering(filters) && shown > 0 && (
          <>
            <Button variant="ghost" className="px-2.5" onClick={onClear}>
              <X size={16} aria-hidden /> Clear
            </Button>
            <output className="whitespace-nowrap text-ink-2 max-sm:pr-4">
              {shown === 1 ? '1 task matches' : `${shown} tasks match`}
            </output>
          </>
        )}
      </div>
    </search>
  )
}

const chip = (on: boolean) =>
  clsx(
    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[9px] px-3 font-medium whitespace-nowrap transition-colors max-sm:px-2.5',
    on ? 'bg-ink text-table' : 'text-ink-2 hover:bg-ink/8 hover:text-ink data-[state=open]:bg-ink/8',
  )

function FilterMenu({ name, count, children }: { name: string; count: number; children: ReactNode }) {
  return (
    <Menu
      className="w-56"
      trigger={
        <button type="button" className={chip(count > 0)}>
          {name}
          {count > 0 && (
            <span className="tabular-nums">
              {count}
              <span className="sr-only"> selected</span>
            </span>
          )}
          <ChevronDown size={15} aria-hidden />
        </button>
      }
    >
      <fieldset aria-label={`Filter by ${name.toLowerCase()}`}>{children}</fieldset>
    </Menu>
  )
}
