import { useEffect, useState } from 'react'
import { addDays, startOfToday } from 'date-fns'

/** Today's date, kept right in a tab that stays open past midnight. */
export function useToday(): Date {
  const [today, setToday] = useState(startOfToday)

  useEffect(() => {
    const refresh = () => setToday((prev) => (startOfToday().getTime() === prev.getTime() ? prev : startOfToday()))
    const timer = setTimeout(refresh, addDays(today, 1).getTime() - Date.now() + 1000)
    // Timers pause while a laptop sleeps, so check again when the tab is back.
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [today])

  return today
}
