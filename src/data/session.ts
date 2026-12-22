import { supabase } from '@/lib/supabase'

let pending: Promise<string> | null = null

async function openSession(): Promise<string> {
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
