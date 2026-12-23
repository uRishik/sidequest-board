import { Button } from '@/components/Button'

/** One answer for the whole board when the filters leave nothing. */
export function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <output className="tile !absolute inset-x-4 top-[30%] mx-auto flex max-w-md flex-col items-center gap-5 rounded-2xl p-8 text-center">
      <p className="poster-type text-xl">No task matches these filters</p>
      <Button variant="primary" onClick={onClear}>
        Clear filters
      </Button>
    </output>
  )
}
