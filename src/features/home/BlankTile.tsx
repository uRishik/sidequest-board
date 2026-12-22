import type { Color } from '@/data/types'

interface BlankTileProps {
  /** Colour of the label strip at the top. */
  tone?: Color
  /** Length of each line of "text", in percent. */
  lines?: number[]
  /** Colour of the person it belongs to. */
  person?: Color
}

/** A task tile with its text left out, for boards that are only a backdrop. */
export function BlankTile({ tone, lines = [85], person }: BlankTileProps) {
  return (
    <div className="tile flex flex-col gap-1.5 p-2.5">
      {tone && <span data-tone={tone} className="h-2 w-8 rounded-full bg-tone/45" />}
      {lines.map((width, i) => <span key={i} className="h-2 rounded-full bg-ink/14" style={{ width: `${width}%` }} />)}
      {person && <span data-tone={person} className="mt-0.5 ml-auto size-4.5 rounded-full bg-tone" />}
    </div>
  )
}
