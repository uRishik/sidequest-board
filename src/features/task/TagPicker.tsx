import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { LabelChip, Token } from '@/components/Token'
import { Option } from '@/components/Menu'
import { COLORS, type Color, type Tag } from '@/data/types'
import type { TagTable } from '@/data/api'
import { useCreateTag, useLabels, useMembers } from '@/data/hooks'

export const TAG_WORDS = {
  members: { add: 'Add a teammate', placeholder: 'Name', empty: 'No teammates yet. Add the first one below.' },
  labels: { add: 'Create a label', placeholder: 'Label name', empty: 'No labels yet. Create the first one below.' },
} as const

/** The colour used least so far, so neighbours are easy to tell apart. */
function nextColor(tags: Tag[]): Color {
  const uses = (color: Color) => tags.filter((t) => t.color === color).length
  return COLORS.toSorted((a, b) => uses(a) - uses(b))[0]!
}

export function useTags(table: TagTable): Tag[] {
  const members = useMembers()
  const labels = useLabels()
  return (table === 'members' ? members : labels).data ?? []
}

export function TagView({ table, tag }: { table: TagTable; tag: Tag }) {
  if (table === 'labels') return <LabelChip label={tag} />
  return (
    <>
      <Token member={tag} />
      <span className="truncate">{tag.name}</span>
    </>
  )
}

/** Adds a teammate or label. Hands back the new id so the caller can use it. */
export function NewTagForm({ table, onCreated }: { table: TagTable; onCreated?: (id: string) => void }) {
  const tags = useTags(table)
  const create = useCreateTag(table)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState('')
  const words = TAG_WORDS[table]

  function submit(event: FormEvent) {
    event.preventDefault()
    // React passes submit events up through portals; without this, adding a
    // label inside the new-task dialog would also create the task.
    event.stopPropagation()
    const trimmed = name.trim()
    if (!trimmed) return setProblem('Type a name first.')
    if (table === 'labels' && tags.some((t) => t.name.toLowerCase() === trimmed.toLowerCase())) {
      return setProblem(`There is already a “${trimmed}” label.`)
    }
    const id = crypto.randomUUID()
    create({ id, name: trimmed, color: nextColor(tags) })
    onCreated?.(id)
    setName('')
  }

  return (
    <form onSubmit={submit}>
      <div className="flex gap-1.5">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setProblem('')
          }}
          maxLength={table === 'members' ? 60 : 30}
          placeholder={words.placeholder}
          aria-label={words.add}
          aria-invalid={problem !== ''}
          className="h-9 min-w-0 flex-1 rounded-lg bg-field px-2.5 max-sm:text-[16px]"
        />
        <button type="submit" aria-label={words.add} className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink text-table hover:opacity-85">
          <Plus size={17} strokeWidth={2.5} />
        </button>
      </div>
      {problem && <p role="alert" data-tone="red" className="px-1 pt-1.5 text-xs text-tone-text">{problem}</p>}
    </form>
  )
}

interface TagPickerProps {
  table: TagTable
  selected: string[]
  onToggle: (id: string, on: boolean) => void
}

export function TagPicker({ table, selected, onToggle }: TagPickerProps) {
  const tags = useTags(table)
  return (
    <fieldset aria-label={table === 'members' ? 'Assignees' : 'Labels'}>
      {tags.length === 0 && <p className="px-2 py-2 text-sm text-ink-3">{TAG_WORDS[table].empty}</p>}
      <div className="max-h-56 overflow-y-auto">
        {tags.map((tag) => (
          <Option key={tag.id} multiple selected={selected.includes(tag.id)} onSelect={() => onToggle(tag.id, !selected.includes(tag.id))}>
            <TagView table={table} tag={tag} />
          </Option>
        ))}
      </div>
      <div className="mt-1.5 border-t border-line p-1 pt-2.5">
        <NewTagForm table={table} onCreated={(id) => onToggle(id, true)} />
      </div>
    </fieldset>
  )
}
