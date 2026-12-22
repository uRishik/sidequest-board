import { useMemo, useSyncExternalStore } from 'react'

/**
 * The open task and the filters live in the query string, so a reload, the
 * back button and a bookmark all restore what was on screen.
 */

let search = window.location.search
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

window.addEventListener('popstate', () => {
  search = window.location.search
  notify()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSearch(): URLSearchParams {
  const current = useSyncExternalStore(subscribe, () => search)
  return useMemo(() => new URLSearchParams(current), [current])
}

/** `push` adds a history entry (opening a task); `replace` does not (typing a search). */
export function updateSearch(edit: (params: URLSearchParams) => void, mode: 'push' | 'replace' = 'replace') {
  const params = new URLSearchParams(search)
  edit(params)
  const next = params.size ? `?${params}` : ''
  if (next === search) return
  search = next
  try {
    window.history[`${mode}State`](null, '', next || window.location.pathname)
  } catch {
    // Safari limits how often a page may do this. The screen still updates;
    // only the address bar lags behind.
  }
  notify()
}

/** The home page, reached from the board. The back button returns too. */
export const openHome = () => updateSearch((p) => p.set('home', ''), 'push')
export const closeHome = () => updateSearch((p) => p.delete('home'))
