import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Moon, Plus, Sun, UserRoundPlus, WifiOff } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { toast } from 'sonner'
import { Button, IconButton, Tip } from '@/components/Button'
import { Logo } from '@/components/glyphs'
import { Token } from '@/components/Token'
import type { TagTable } from '@/data/api'
import { useLabels, useLiveBoard, useMembers, useTasks } from '@/data/hooks'
import { ensureGuest } from '@/data/session'
import type { NewTask, Status, Task } from '@/data/types'
import { Board } from '@/features/board/Board'
import { BoardSkeleton, Trouble, Welcome } from '@/features/board/screens'
import { FilterBar, isTyping } from '@/features/filters/FilterBar'
import { matches } from '@/features/filters/filters'
import { useFilters } from '@/features/filters/useFilters'
import { ScoreTrack } from '@/features/stats/ScoreTrack'
import { NewTaskDialog } from '@/features/task/NewTaskDialog'
import { TaskPanel } from '@/features/task/TaskPanel'
import { TagManager } from '@/features/team/TagManager'
import { explain } from '@/lib/errors'
import { isConfigured } from '@/lib/supabase'
import { useTheme } from '@/lib/theme'
import { updateSearch, useSearch } from '@/lib/url'
import { useOnline } from '@/lib/useOnline'
import { useToday } from '@/lib/useToday'

/** Opens the guest session, then hands over to the board. */
export function App() {
  const session = useQuery({ queryKey: ['session'], queryFn: ensureGuest, enabled: isConfigured, staleTime: Infinity, networkMode: 'always' })

  if (!isConfigured) {
    return <Frame><Trouble title="Supabase is not connected" detail="Copy .env.example to .env.local, fill in the project URL and publishable key, then restart the dev server." /></Frame>
  }
  if (session.isError) {
    return <Frame><Trouble title="Your board could not be opened" detail={explain(session.error)} onRetry={() => void session.refetch()} busy={session.isFetching} /></Frame>
  }
  if (session.isPending) return <Frame><BoardSkeleton /></Frame>
  return <Workspace userId={session.data} />
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-[68px] shrink-0 items-center px-4 md:px-6"><Brand /></header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  )
}

const Brand = () => (
  <h1 className="flex items-center gap-2.5 text-lg font-bold tracking-[-0.01em]"><Logo /> Sidequest</h1>
)

type Popup = { kind: 'new'; status: Status } | { kind: 'manage'; table: TagTable }

const openTask = (id: string) => updateSearch((p) => p.set('task', id), 'push')
const closeTask = () => updateSearch((p) => p.delete('task'))

function Workspace({ userId }: { userId: string }) {
  const tasksQuery = useTasks()
  const members = useMembers().data ?? NONE
  const labels = useLabels().data ?? NONE
  const { filters, setFilters, clearFilters } = useFilters()
  const { theme, toggle: toggleTheme } = useTheme()
  const [popup, setPopup] = useState<Popup | null>(null)
  const online = useOnline()
  const today = useToday()
  const openId = useSearch().get('task')
  useLiveBoard(userId)

  const tasks = tasksQuery.data ?? NO_TASKS
  const isVisible = useCallback((task: Task) => matches(task, filters, today), [filters, today])
  const shown = useMemo(() => tasks.filter(isVisible).length, [tasks, isVisible])
  const open = openId ? tasks.find((t) => t.id === openId) : undefined
  const ready = tasksQuery.isSuccess
  const isEmpty = ready && tasks.length === 0

  useEffect(() => {
    // A link to a deleted task, or one removed in another tab while open here.
    if (openId && ready && !open) {
      closeTask()
      toast('That task no longer exists')
    }
  }, [openId, ready, open])

  useEffect(() => {
    const newTask = (event: KeyboardEvent) => {
      if (!ready || event.key.toLowerCase() !== 'n' || isTyping(event)) return
      event.preventDefault()
      setPopup({ kind: 'new', status: 'todo' })
    }
    window.addEventListener('keydown', newTask)
    return () => window.removeEventListener('keydown', newTask)
  }, [ready])

  const addTask = useCallback((status: Status) => setPopup({ kind: 'new', status }), [])
  const toggleAssignee = (id: string) =>
    setFilters({ assignees: filters.assignees.includes(id) ? filters.assignees.filter((a) => a !== id) : [...filters.assignees, id] })

  /** A new task that the current filters hide would look like it was lost. */
  const explainIfHidden = (task: NewTask) => {
    if (matches(task, filters, today)) return
    toast('Task created, but your filters hide it', { action: { label: 'Clear filters', onClick: clearFilters } })
  }

  return (
    <div className="flex h-dvh flex-col">
      {!online && (
        <output data-tone="yellow" className="flex shrink-0 items-center justify-center gap-2 bg-tone px-4 py-1.5 text-center text-sm font-medium text-[#1c2340]">
          <WifiOff size={15} aria-hidden /> You are offline. Changes are saved when you reconnect, so keep this tab open.
        </output>
      )}
      <header className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 px-4 pt-4 pb-3 md:px-6">
        <Brand />
        <div className="order-last flex w-full min-w-0 lg:order-none lg:w-auto lg:flex-1">
          {ready && !isEmpty && (
            <ScoreTrack tasks={tasks} overdueOnly={filters.due === 'overdue'} onToggleOverdue={() => setFilters({ due: filters.due === 'overdue' ? null : 'overdue' })} />
          )}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <ul aria-label="Team" className="flex items-center gap-1 max-sm:hidden">
            {members.slice(0, 6).map((member) => (
              <li key={member.id}>
                <Tip text={`Show ${member.name}’s tasks`}>
                  <button
                    type="button"
                    aria-label={`Show ${member.name}’s tasks`}
                    aria-pressed={filters.assignees.includes(member.id)}
                    onClick={() => toggleAssignee(member.id)}
                    className="block rounded-full p-0.5 pb-1 outline-offset-0 aria-pressed:outline-2 aria-pressed:outline-ink"
                  >
                    <Token member={member} size="md" />
                  </button>
                </Tip>
              </li>
            ))}
          </ul>
          <IconButton label="Manage team" disabled={!ready} onClick={() => setPopup({ kind: 'manage', table: 'members' })}><UserRoundPlus size={18} /></IconButton>
          <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
          <Button variant="primary" className="ml-1.5" disabled={!ready} onClick={() => addTask('todo')} aria-keyshortcuts="n">
            <Plus size={17} strokeWidth={2.5} aria-hidden /> New task
          </Button>
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 flex-col">
        {tasksQuery.isPending && <BoardSkeleton />}
        {tasksQuery.isError && !tasksQuery.data && (
          <Trouble title="Your tasks could not be loaded" detail={explain(tasksQuery.error)} onRetry={() => void tasksQuery.refetch()} busy={tasksQuery.isFetching} />
        )}
        {tasksQuery.data && (
          <>
            {!isEmpty && (
              <FilterBar filters={filters} onChange={setFilters} onClear={clearFilters} members={members} labels={labels} shown={shown} onManageLabels={() => setPopup({ kind: 'manage', table: 'labels' })} />
            )}
            <Board tasks={tasks} isVisible={isVisible} members={members} labels={labels} onAdd={addTask} onOpen={openTask} />
            {isEmpty && <Welcome onAdd={() => addTask('todo')} />}
          </>
        )}
      </main>

      <Dialog.Root open={open !== undefined} onOpenChange={(next) => !next && closeTask()}>
        {open && <TaskPanel key={open.id} task={open} tasks={tasks} onClose={closeTask} />}
      </Dialog.Root>
      <Dialog.Root open={popup !== null} onOpenChange={(next) => !next && setPopup(null)}>
        {popup?.kind === 'new' && <NewTaskDialog status={popup.status} tasks={tasks} onCreated={explainIfHidden} onClose={() => setPopup(null)} />}
        {popup?.kind === 'manage' && <TagManager table={popup.table} tasks={tasks} />}
      </Dialog.Root>
    </div>
  )
}

// Stable references, so memoised children do not re-render while loading.
const NONE: never[] = []
const NO_TASKS: Task[] = []
