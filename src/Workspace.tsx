import { useCallback, useEffect, useMemo, useState } from 'react'
import { Keyboard, ListFilter, Moon, Plus, Sun, UserRoundPlus, WifiOff } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { toast } from 'sonner'
import { Brand } from '@/components/Brand'
import { Button, IconButton } from '@/components/Button'
import { Trouble } from '@/components/Trouble'
import type { TagTable } from '@/data/api'
import { useCreateTask, useDealBoard, useLabels, useLiveBoard, useMembers, useTasks, useUnsavedWarning } from '@/data/hooks'
import { isFirstVisit } from '@/data/session'
import type { NewTask, SampleBoard, Status, Task } from '@/data/types'
import { Board } from '@/features/board/Board'
import { BoardSkeleton } from '@/features/board/BoardSkeleton'
import type { Point } from '@/features/board/deal'
import { NoMatches } from '@/features/board/NoMatches'
import { Welcome } from '@/features/board/Welcome'
import { FilterBar } from '@/features/filters/FilterBar'
import { isFiltering, matches } from '@/features/filters/filters'
import { useFilters } from '@/features/filters/useFilters'
import { Shortcuts } from '@/features/help/Shortcuts'
import { ScoreTrack } from '@/features/stats/ScoreTrack'
import { NewTaskDialog } from '@/features/task/NewTaskDialog'
import { TaskPanel } from '@/features/task/TaskPanel'
import { TagManager } from '@/features/team/TagManager'
import { TeamTokens } from '@/features/team/TeamTokens'
import { explain } from '@/lib/errors'
import { isTyping } from '@/lib/keyboard'
import { bottomPosition } from '@/lib/ordering'
import { useTheme } from '@/lib/theme'
import { updateSearch, useSearch } from '@/lib/url'
import { useOnline } from '@/lib/useOnline'
import { useToday } from '@/lib/useToday'

type Popup = { kind: 'new'; status: Status; title: string } | { kind: 'manage'; table: TagTable } | { kind: 'shortcuts' }

const openTask = (id: string) => updateSearch((p) => p.set('task', id), 'push')
const closeTask = () => updateSearch((p) => p.delete('task'))
const newTask = (status: Status = 'todo', title = ''): Popup => ({ kind: 'new', status, title })

/** The board and everything around it, once there is a guest session. */
export function Workspace({ userId }: { userId: string }) {
  const tasksQuery = useTasks()
  const members = useMembers().data ?? NONE
  const labels = useLabels().data ?? NONE
  const create = useCreateTask()
  const dealBoard = useDealBoard()
  const { filters, setFilters, clearFilters } = useFilters()
  const { theme, toggle: toggleTheme } = useTheme()
  const [popup, setPopup] = useState<Popup | null>(null)
  const [adding, setAdding] = useState<Status | null>(null)
  const [dealtFrom, setDealtFrom] = useState<Point | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const online = useOnline()
  const today = useToday()
  const openId = useSearch().get('task')
  useLiveBoard(userId)
  useUnsavedWarning()

  const tasks = tasksQuery.data ?? NO_TASKS
  const isVisible = useCallback((task: Task) => matches(task, filters, today), [filters, today])
  const shown = useMemo(() => tasks.filter(isVisible).length, [tasks, isVisible])
  const open = openId ? tasks.find((t) => t.id === openId) : undefined
  const ready = tasksQuery.isSuccess
  const filtering = isFiltering(filters)

  // The welcome is for an untouched board. Finishing off the last task later
  // should leave an empty board, not send someone back to the beginning.
  const [started, setStarted] = useState(false)
  if (tasks.length > 0 && !started) setStarted(true)
  const welcome = tasksQuery.data ? !started : tasksQuery.isPending && isFirstVisit

  useEffect(() => {
    // A link to a deleted task, or one removed in another tab while open here.
    if (openId && ready && !open) {
      closeTask()
      toast('That task no longer exists')
    }
  }, [openId, ready, open])

  useEffect(() => {
    document.title = open ? `${open.title} - Sidequest` : 'Sidequest'
  }, [open])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!ready || isTyping(event)) return
      const next = { n: newTask(), '?': { kind: 'shortcuts' } as Popup }[event.key.toLowerCase()]
      if (!next) return
      event.preventDefault()
      setPopup(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ready])

  /** A new task that the current filters hide would look like it was lost. */
  const explainIfHidden = (task: NewTask) => {
    if (matches(task, filters, today)) return
    toast('Task created, but your filters hide it', { action: { label: 'Clear filters', onClick: clearFilters } })
  }

  function quickAdd(status: Status, title: string, lastPosition: string | null) {
    const task: NewTask = {
      id: crypto.randomUUID(), title, status, position: bottomPosition(lastPosition),
      description: '', priority: 'normal', due_date: null, assigneeIds: [], labelIds: [],
    }
    create(task)
    explainIfHidden(task)
  }

  function deal(board: SampleBoard, from: Point) {
    setDealtFrom(from)
    dealBoard(board)
  }

  return (
    <div className="flex h-dvh flex-col">
      {!online && (
        <output data-tone="yellow" className="flex shrink-0 items-center justify-center gap-2 bg-tone px-4 py-1.5 text-center text-sm font-medium text-[#1a2250]">
          <WifiOff size={15} aria-hidden /> You are offline. Changes are saved when you reconnect, so keep this tab open.
        </output>
      )}
      <div className="mx-auto flex min-h-0 w-full max-w-[1720px] flex-1 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 px-4 pt-3.5 pb-3 max-md:pb-2 md:px-6">
          <Brand />
          {!welcome && ready && tasks.length > 0 && (
            <div className="order-last flex w-full min-w-0 lg:order-none lg:w-auto lg:flex-1">
              <ScoreTrack tasks={tasks} overdueOnly={filters.due === 'overdue'} onToggleOverdue={() => setFilters({ due: filters.due === 'overdue' ? null : 'overdue' })} />
            </div>
          )}
          <div className="ml-auto flex min-h-9 items-center gap-1">
            {!welcome && (
              <>
                <TeamTokens members={members} selected={filters.assignees} onChange={(assignees) => setFilters({ assignees })} onManage={() => setPopup({ kind: 'manage', table: 'members' })} />
                <IconButton label="Search and filter" className="md:hidden" aria-expanded={filtersOpen || filtering} disabled={!ready} onClick={() => setFiltersOpen(!filtersOpen)}>
                  <ListFilter size={19} />
                </IconButton>
                <IconButton label="Manage team" disabled={!ready} onClick={() => setPopup({ kind: 'manage', table: 'members' })}><UserRoundPlus size={18} /></IconButton>
                <IconButton label="Keyboard shortcuts" shortcut="?" className="max-md:hidden pointer-coarse:hidden" onClick={() => setPopup({ kind: 'shortcuts' })}><Keyboard size={18} /></IconButton>
              </>
            )}
            <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
            {!welcome && (
              <Button variant="primary" className="ml-1.5 max-md:px-2.5" disabled={!ready} onClick={() => setPopup(newTask())} aria-keyshortcuts="n">
                <Plus size={17} strokeWidth={2.5} aria-hidden /> <span className="max-md:sr-only">New task</span>
              </Button>
            )}
          </div>
        </header>

        <main className="relative flex min-h-0 flex-1 flex-col">
          {welcome && <Welcome ready={ready} onDeal={deal} onStartEmpty={() => { setStarted(true); setAdding('todo') }} />}
          {!welcome && tasksQuery.isPending && <BoardSkeleton />}
          {tasksQuery.isError && !tasksQuery.data && (
            <Trouble title="Your tasks could not be loaded" detail={explain(tasksQuery.error)} onRetry={() => void tasksQuery.refetch()} busy={tasksQuery.isFetching} />
          )}
          {!welcome && tasksQuery.data && (
            <>
              {tasks.length > 0 && (
                <FilterBar
                  filters={filters} onChange={setFilters} onClear={clearFilters} members={members} labels={labels} shown={shown}
                  onManageLabels={() => setPopup({ kind: 'manage', table: 'labels' })}
                  open={filtersOpen || filtering}
                />
              )}
              <Board
                tasks={tasks} isVisible={isVisible} members={members} labels={labels} dealtFrom={dealtFrom}
                adding={adding} onAdding={setAdding} onAdd={quickAdd} onDetails={(status, title) => setPopup(newTask(status, title))} onOpen={openTask}
              />
              {filtering && shown === 0 && tasks.length > 0 && <NoMatches onClear={clearFilters} />}
            </>
          )}
        </main>
      </div>

      <Dialog.Root open={open !== undefined} onOpenChange={(next) => !next && closeTask()}>
        {open && <TaskPanel key={open.id} task={open} tasks={tasks} onClose={closeTask} />}
      </Dialog.Root>
      <Dialog.Root open={popup !== null} onOpenChange={(next) => !next && setPopup(null)}>
        {popup?.kind === 'new' && <NewTaskDialog status={popup.status} title={popup.title} tasks={tasks} onCreated={explainIfHidden} onClose={() => setPopup(null)} />}
        {popup?.kind === 'manage' && <TagManager table={popup.table} tasks={tasks} />}
        {popup?.kind === 'shortcuts' && <Shortcuts />}
      </Dialog.Root>
    </div>
  )
}

// Stable references, so memoised children do not re-render while loading.
const NONE: never[] = []
const NO_TASKS: Task[] = []
