import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Button, IconButton } from '@/components/Button'
import { EditableText } from '@/components/EditableText'
import { Menu, MenuClose } from '@/components/Menu'
import { LabelChip } from '@/components/Token'
import { WindowHead } from '@/components/WindowHead'
import type { TagTable } from '@/data/api'
import { useDeleteTag, useUpdateTag } from '@/data/hooks'
import { COLORS, type Color, type Tag, type Task } from '@/data/types'
import { Portrait } from '@/features/cast/Portrait'
import { focusDialog } from '@/lib/keyboard'
import { NewTagForm, TAG_WORDS, useTags } from '@/features/task/TagPicker'

const WORDS = {
  members: {
    paper: 'sky',
    title: 'Team',
    about: 'People you can assign tasks to. Press a face to change its color.',
    remove: (name: string) => `Remove ${name} from the team`,
  },
  labels: {
    paper: 'pink',
    title: 'Labels',
    about: 'Tags for grouping and filtering tasks.',
    remove: (name: string) => `Delete the ${name} label`,
  },
} as const

/** The bin button disappears when it asks, so focus moves to the safe answer. */
const focusOnMount = (button: HTMLButtonElement | null) => button?.focus()

const countTasks = (count: number) => (count === 1 ? '1 task' : `${count} tasks`)

/** Add, rename, recolour and remove teammates or labels. */
export function TagManager({ table, tasks }: { table: TagTable; tasks: Task[] }) {
  const tags = useTags(table)
  const update = useUpdateTag(table)
  const remove = useDeleteTag(table)
  const [confirming, setConfirming] = useState<string | null>(null)
  const words = WORDS[table]
  const uses = (id: string) =>
    tasks.filter((t) => (table === 'members' ? t.assigneeIds : t.labelIds).includes(id)).length

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay-in fixed inset-0 z-30 bg-(--scrim)" />
      <div className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center sm:items-start sm:p-4 sm:pt-[14vh]">
        <Dialog.Content
          onOpenAutoFocus={focusDialog}
          className="dialog-in pointer-events-auto flex max-h-[80dvh] w-full flex-col overflow-clip rounded-t-2xl bg-card shadow-[0_24px_56px_-12px_var(--lift)] outline-none sm:max-w-md sm:rounded-2xl"
        >
          <WindowHead paper={words.paper} title={words.title} />
          <Dialog.Description className="px-5 pt-4 text-ink-2">{words.about}</Dialog.Description>

          <ul className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
            {tags.length === 0 && <li className="px-2 py-3 text-ink-3">{TAG_WORDS[table].empty}</li>}
            {tags.map((tag) =>
              confirming === tag.id ? (
                <li key={tag.id} className="flex items-center gap-2 rounded-xl bg-field px-2 py-1">
                  {table === 'members' && <Portrait color={tag.color} mood="surprised" />}
                  <p className="min-w-0 flex-1 wrap-anywhere">
                    {table === 'members' ? 'Remove' : 'Delete'} {tag.name} from {countTasks(uses(tag.id))}?
                  </p>
                  <Button ref={focusOnMount} variant="ghost" className="h-8 px-2.5" onClick={() => setConfirming(null)}>
                    Keep
                  </Button>
                  <Button variant="danger" className="h-8 px-2.5" onClick={() => remove(tag.id)}>
                    {table === 'members' ? 'Remove' : 'Delete'}
                  </Button>
                </li>
              ) : (
                <li key={tag.id} className="flex items-center gap-2 rounded-lg px-2 py-1">
                  <ColorMenu table={table} tag={tag} onPick={(color) => update({ id: tag.id, patch: { color } })} />
                  <EditableText
                    value={tag.name}
                    onCommit={(name) => update({ id: tag.id, patch: { name } })}
                    required
                    singleLine
                    maxLength={table === 'members' ? 60 : 30}
                    aria-label={`Name of ${tag.name}`}
                    className="min-w-0 flex-1 rounded-md px-2 py-1.5 hover:bg-field focus:bg-field max-sm:text-[16px]"
                  />
                  <span className="text-sm text-ink-3 tabular-nums">{countTasks(uses(tag.id))}</span>
                  <IconButton
                    label={words.remove(tag.name)}
                    // Ask first only when tasks would lose something.
                    onClick={() => (uses(tag.id) > 0 ? setConfirming(tag.id) : remove(tag.id))}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </li>
              ),
            )}
          </ul>

          <div className="border-t border-line px-5 pt-4 pb-5">
            <NewTagForm table={table} />
          </div>
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  )
}

function ColorMenu({ table, tag, onPick }: { table: TagTable; tag: Tag; onPick: (color: Color) => void }) {
  return (
    <Menu
      className="w-auto"
      trigger={
        <button
          type="button"
          // A label starts with what is visible, so voice control can find it.
          aria-label={table === 'members' ? `Change the color of ${tag.name}` : `Aa, change the color of ${tag.name}`}
          className="grid min-h-8 min-w-8 place-items-center rounded-full"
        >
          {table === 'members' ? (
            <Portrait color={tag.color} mood="awake" />
          ) : (
            <LabelChip label={{ ...tag, name: 'Aa' }} />
          )}
        </button>
      }
    >
      <div className="grid grid-cols-4 gap-1">
        {COLORS.map((color) => (
          <MenuClose key={color} asChild>
            <button
              type="button"
              aria-label={color}
              aria-pressed={color === tag.color}
              onClick={() => onPick(color)}
              className="grid size-9 place-items-center rounded-lg hover:bg-field aria-pressed:bg-field"
            >
              <span data-tone={color} className="token size-5 rounded-full" />
            </button>
          </MenuClose>
        ))}
      </div>
    </Menu>
  )
}
