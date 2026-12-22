import { Button } from '@/components/Button'

/** One answer for the whole board when the filters leave nothing. */
export function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <output className="absolute inset-x-4 top-[38%] mx-auto flex max-w-sm flex-col items-center gap-4 text-center">
      <p className="text-xl font-semibold text-balance">No task matches these filters</p>
      <Button variant="primary" onClick={onClear}>Clear filters</Button>
    </output>
  )
}
