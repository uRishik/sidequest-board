import { useMemo, useSyncExternalStore } from 'react'

/**
 * Two pages: the home page at / and the board at /board. Anything else is a
 * wrong address, and says so. The open task and the
 * filters live in the board's query string, so a reload, the back button and a
 * bookmark all restore what was on screen.
 */
const BOARD = '/board'

/** Before the board had its own address, its links looked like /?task=. */
const OLD_LINK = /[?&](task|q|priority|assignee|label|due)=/

if (window.location.pathname !== BOARD && OLD_LINK.test(window.location.search)) {
  window.history.replaceState(null, '', BOARD + window.location.search)
}

const read = () => window.location.pathname + window.location.search
let address = read()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

window.addEventListener('popstate', () => {
  address = read()
  notify()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const useAddress = () => useSyncExternalStore(subscribe, () => address)
const queryOf = (from: string) => from.split('?')[1] ?? ''

function go(next: string, mode: 'push' | 'replace') {
  if (next === address) return
  address = next
  try {
    window.history[`${mode}State`](null, '', next)
  } catch {
    // Safari limits how often a page may do this. The screen still updates;
    // only the address bar lags behind.
  }
  notify()
}

type Page = 'home' | 'board' | 'lost'

export function usePage(): Page {
  const path = useAddress().split('?')[0]
  return path === '/' ? 'home' : path === BOARD ? 'board' : 'lost'
}
export const openHome = () => go('/', 'push')
export const openBoard = () => go(BOARD, 'push')

export function useSearch(): URLSearchParams {
  const query = queryOf(useAddress())
  return useMemo(() => new URLSearchParams(query), [query])
}

/** `push` adds a history entry (opening a task); `replace` does not (typing a search). */
export function updateSearch(edit: (params: URLSearchParams) => void, mode: 'push' | 'replace' = 'replace') {
  const params = new URLSearchParams(queryOf(address))
  edit(params)
  go(BOARD + (params.size ? `?${params}` : ''), mode)
}
