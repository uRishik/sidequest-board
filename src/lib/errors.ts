interface ErrorLike {
  name?: string
  code?: string
  message?: string
  status?: number
}

const asErrorLike = (error: unknown): ErrorLike =>
  typeof error === 'object' && error !== null ? (error as ErrorLike) : {}

/** How the browsers put it, for a request and for a part of the app that did not arrive. */
const NO_ANSWER = /failed to fetch|networkerror|load failed|fetch failed|timed out|(importing|imported) (a )?module/i

/** The request never got an answer, so trying again may work. */
export function isConnectionError(error: unknown): boolean {
  const { name, message = '', status } = asErrorLike(error)
  // Supabase's name for a sign-in or refresh that got no answer.
  if (name === 'AuthRetryableFetchError') return true
  return status === 0 || NO_ANSWER.test(message)
}

export const hasCode = (error: unknown, code: string) => asErrorLike(error).code === code

/** What went wrong and what to do about it, in words a person can act on. */
export function explain(error: unknown): string {
  const { code, status } = asErrorLike(error)
  if (isConnectionError(error)) return 'Check your internet connection and try again.'
  if (code === 'anonymous_provider_disabled') {
    return 'Guest sign-in is turned off for this project. Turn on anonymous sign-ins in Supabase under Authentication.'
  }
  if (code === 'over_request_rate_limit' || status === 429) {
    return 'Too many new guest boards were started from this network. Wait a few minutes and try again.'
  }
  if (code === '23505') return 'That name is already taken. Pick a different one.'
  if (code === '23503') return 'It was removed in another tab. The board has been refreshed.'
  if (code === '54000') return 'This board is full. Delete something you no longer need and try again.'
  if (code === '23514') return 'That value is too long or empty. Change it and try again.'
  return 'Something went wrong on the server. Try again in a moment.'
}
