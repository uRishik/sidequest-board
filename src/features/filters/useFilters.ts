import { useCallback, useMemo } from 'react'
import { updateSearch, useSearch } from '@/lib/url'
import { NO_FILTERS, readFilters, writeFilters, type Filters } from './filters'

export function useFilters() {
  const params = useSearch()
  const filters = useMemo(() => readFilters(params), [params])
  const setFilters = useCallback((patch: Partial<Filters>) => {
    updateSearch((next) => writeFilters(next, { ...readFilters(next), ...patch }))
  }, [])
  const clearFilters = useCallback(() => updateSearch((next) => writeFilters(next, NO_FILTERS)), [])
  return { filters, setFilters, clearFilters }
}
