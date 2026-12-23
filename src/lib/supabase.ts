const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const isConfigured = Boolean(url && key)

/** A request with no answer by now fails, so it can be retried or explained. */
const PATIENCE_MS = 8000

/** Lets a save outlive a closed tab. Browsers refuse this above 64 KB. */
const canOutliveTab = (init?: RequestInit) =>
  init?.method !== undefined && init.method !== 'GET' && String(init.body ?? '').length < 16_000

const fetchWithLimit: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(PATIENCE_MS),
    keepalive: canOutliveTab(init),
  })

const load = () =>
  import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url ?? 'http://localhost', key ?? 'missing', {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      global: { fetch: fetchWithLimit },
      db: { retry: false }, // TanStack Query decides when to retry
    }),
  )

let client: ReturnType<typeof load> | null = null

/** The one client. It is a download of its own, so the home page appears without waiting for it. */
export function connect() {
  client ??= load().catch((error: unknown) => {
    client = null // Otherwise trying again would fail with the same answer.
    throw error
  })
  return client
}
