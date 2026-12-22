import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { WifiOff } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { Trouble } from '@/components/Trouble'
import { useDealBoard, useLiveBoard, useTasks, useUnsavedWarning } from '@/data/hooks'
import { ensureGuest, isFirstVisit } from '@/data/session'
import type { SampleBoard } from '@/data/types'
import { BoardSkeleton } from '@/features/board/BoardSkeleton'
import type { Point } from '@/features/board/deal'
import { Home } from '@/features/home/Home'
import { explain } from '@/lib/errors'
import { isConfigured } from '@/lib/supabase'
import { closeHome, useSearch } from '@/lib/url'
import { useOnline } from '@/lib/useOnline'
import { Workspace } from './Workspace'

/** Opens the guest session, then decides between the home page and the board. */
export function App() {
  const session = useQuery({ queryKey: ['session'], queryFn: ensureGuest, enabled: isConfigured, staleTime: Infinity, networkMode: 'always' })
  const userId = session.data
  const tasks = useTasks(userId !== undefined)
  const dealBoard = useDealBoard()
  const askedForHome = useSearch().has('home')
  const [dealtFrom, setDealtFrom] = useState<Point | null>(null)
  const [startEmpty, setStartEmpty] = useState(false)
  useLiveBoard(userId)
  useUnsavedWarning()

  // Home is for an untouched board. Finishing off the last task later should
  // leave an empty board, not send someone back to the beginning.
  const [started, setStarted] = useState(false)
  if (tasks.data && tasks.data.length > 0 && !started) setStarted(true)
  const untouched = tasks.data ? !started : tasks.isPending && isFirstVisit

  if (!isConfigured) {
    return <Frame><Trouble title="Supabase is not connected" detail="Run npm run demo to try the app without an account. To use your own project, copy .env.example to .env.local, fill in the URL and publishable key, then restart." /></Frame>
  }
  if (session.isError) {
    return <Frame><Trouble title="Your board could not be opened" detail={explain(session.error)} onRetry={() => void session.refetch()} busy={session.isFetching} /></Frame>
  }

  if (untouched || askedForHome) {
    // Coming back from here is not a new deal.
    const leave = () => {
      setDealtFrom(null)
      setStartEmpty(false)
      closeHome()
    }
    const deal = (board: SampleBoard, from: Point) => {
      setDealtFrom(from)
      dealBoard(board)
      closeHome()
    }
    const begin = () => {
      setStarted(true)
      setStartEmpty(true)
      closeHome()
    }
    return (
      <>
        <OfflineNotice />
        <Home ready={tasks.isSuccess} onReturn={untouched ? undefined : leave} onDeal={deal} onStartEmpty={begin} />
      </>
    )
  }
  if (userId === undefined) return <Frame><BoardSkeleton /></Frame>
  return (
    <div className="flex h-dvh flex-col">
      <OfflineNotice />
      <Workspace dealtFrom={dealtFrom} startAdding={startEmpty} />
    </div>
  )
}

function OfflineNotice() {
  if (useOnline()) return null
  return (
    <output data-tone="yellow" className="flex shrink-0 items-center justify-center gap-2 bg-tone px-4 py-1.5 text-center text-sm font-medium text-[#1a2250]">
      <WifiOff size={15} aria-hidden /> You are offline. Changes are saved when you reconnect, so keep this tab open.
    </output>
  )
}

/** The page before there is a board. The header is as tall as the real one, so nothing jumps. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <header className="ground-cobalt flex h-16 shrink-0 items-center px-4 md:px-6"><div className="mx-auto w-full max-w-[1720px]"><Brand /></div></header>
      <main className="mx-auto flex min-h-0 w-full max-w-[1720px] flex-1 flex-col pt-4">{children}</main>
    </div>
  )
}
