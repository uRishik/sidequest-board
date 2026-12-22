import { useQuery } from '@tanstack/react-query'
import { Brand } from '@/components/Brand'
import { Trouble } from '@/components/Trouble'
import { ensureGuest, isFirstVisit } from '@/data/session'
import { BoardSkeleton } from '@/features/board/BoardSkeleton'
import { Welcome } from '@/features/board/Welcome'
import { explain } from '@/lib/errors'
import { isConfigured } from '@/lib/supabase'
import { Workspace } from './Workspace'

const nothing = () => {}

/** Opens the guest session, then hands over to the board. */
export function App() {
  const session = useQuery({ queryKey: ['session'], queryFn: ensureGuest, enabled: isConfigured, staleTime: Infinity, networkMode: 'always' })

  if (!isConfigured) {
    return <Frame><Trouble title="Supabase is not connected" detail="Run npm run demo to try the app without an account. To use your own project, copy .env.example to .env.local, fill in the URL and publishable key, then restart." /></Frame>
  }
  if (session.isError) {
    return <Frame><Trouble title="Your board could not be opened" detail={explain(session.error)} onRetry={() => void session.refetch()} busy={session.isFetching} /></Frame>
  }
  if (session.isPending) {
    return <Frame>{isFirstVisit ? <Welcome ready={false} onDeal={nothing} onStartEmpty={nothing} /> : <BoardSkeleton />}</Frame>
  }
  return <Workspace userId={session.data} />
}

/** The page before there is a board. The header is as tall as the real one, so nothing jumps. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex h-dvh max-w-[1720px] flex-col">
      <header className="flex h-16 shrink-0 items-center px-4 md:px-6"><Brand /></header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  )
}
