import { connect } from '@/lib/supabase'

/**
 * True when this browser has no saved session. Read once at startup, so a new
 * guest sees the welcome at once and a returning one sees their board load.
 */
export const isFirstVisit = !Object.keys(readStorage()).some(
  (key) => key.startsWith('sb-') && key.endsWith('-auth-token'),
)

function readStorage(): Record<string, unknown> {
  try {
    return { ...localStorage }
  } catch {
    return {} // Storage is blocked, so nothing can have been saved.
  }
}

let pending: Promise<string> | null = null

async function openSession(): Promise<string> {
  const supabase = await connect()
  const { data, error } = await supabase.auth.getSession()
  // A saved session that could not be refreshed (offline, say) is still this
  // guest's session. Stop here: signing in again would swap their board for an
  // empty one.
  if (error) throw error
  if (data.session) return data.session.user.id

  const guest = await supabase.auth.signInAnonymously()
  if (guest.error) throw guest.error
  return guest.data.user!.id
}

/**
 * Returns the guest's user id, creating an anonymous account on first launch.
 * Concurrent calls share one request, so a double render (React StrictMode)
 * cannot create two guests.
 */
export function ensureGuest(): Promise<string> {
  pending ??= openSession().finally(() => {
    pending = null
  })
  return pending
}
