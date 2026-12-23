import { Tip } from '@/components/Button'
import { initials, Token } from '@/components/Token'
import type { Tag } from '@/data/types'

const MOST = 6

interface TeamTokensProps {
  members: Tag[]
  /** Ids the board is filtered by. */
  selected: string[]
  onChange: (selected: string[]) => void
  onManage: () => void
}

/** The team in the header. Pressing a token shows that person's tasks. */
export function TeamTokens({ members, selected, onChange, onManage }: TeamTokensProps) {
  const shown = members.length > MOST ? members.slice(0, MOST - 1) : members
  const hidden = members.length - shown.length
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id])

  return (
    <ul aria-label="Team" className="flex items-center gap-1 max-lg:hidden">
      {shown.map((member) => (
        <li key={member.id}>
          <Tip text={`Show ${member.name}’s tasks`}>
            <button
              type="button"
              // Starts with what is visible, so voice control can find it.
              aria-label={`${initials(member.name)}, show ${member.name}’s tasks`}
              aria-pressed={selected.includes(member.id)}
              onClick={() => toggle(member.id)}
              className="block rounded-full p-0.5 pb-1 outline-offset-0 aria-pressed:outline-2 aria-pressed:outline-ink"
            >
              <Token member={member} size="md" />
            </button>
          </Tip>
        </li>
      ))}
      {hidden > 0 && (
        <li>
          <Tip
            text={members
              .slice(shown.length)
              .map((m) => m.name)
              .join(', ')}
          >
            <button
              type="button"
              onClick={onManage}
              className="grid size-8 place-items-center rounded-full bg-card text-xs font-semibold text-ink-2 hover:text-ink"
            >
              +{hidden}
              <span className="sr-only"> more teammates</span>
            </button>
          </Tip>
        </li>
      )}
    </ul>
  )
}
