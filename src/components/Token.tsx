import clsx from 'clsx'
import type { TagTable } from '@/data/api'
import type { Tag } from '@/data/types'

const SIZES = {
  sm: 'size-6 text-[10px]',
  md: 'size-8 text-xs',
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/)
  const letters = words.length > 1 ? [words[0]!, words.at(-1)!].map((w) => [...w][0]) : [...words[0]!].slice(0, 2)
  return letters.join('').toUpperCase()
}

/** A teammate, drawn as a playing piece in their colour. */
export function Token({
  member,
  size = 'sm',
  className,
}: {
  member: Tag
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <span
      data-tone={member.color}
      title={member.name}
      className={clsx('token grid shrink-0 place-items-center rounded-full font-semibold', SIZES[size], className)}
    >
      <span aria-hidden>{initials(member.name)}</span>
      <span className="sr-only">{member.name}</span>
    </span>
  )
}

export function TokenStack({ members, max = 3 }: { members: Tag[]; max?: number }) {
  const shown = members.length > max ? members.slice(0, max - 1) : members
  const hidden = members.length - shown.length
  return (
    <span className="flex gap-0.5 pb-0.5">
      {shown.map((m) => (
        <Token key={m.id} member={m} />
      ))}
      {hidden > 0 && (
        <span
          className="grid size-6 place-items-center rounded-full bg-field text-[10px] font-semibold text-ink-2"
          title={members
            .slice(shown.length)
            .map((m) => m.name)
            .join(', ')}
        >
          +{hidden}
        </span>
      )}
    </span>
  )
}

export function LabelChip({ label }: { label: Tag }) {
  return (
    <span
      data-tone={label.color}
      className="max-w-40 truncate rounded-[5px] bg-tone-soft px-1.5 py-px text-xs font-medium text-tone-text"
    >
      {label.name}
    </span>
  )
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
