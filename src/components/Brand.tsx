import { Logo } from './glyphs'

/** The name of the app. On the board it also leads to the home page. */
export function Brand({ onOpen }: { onOpen?: () => void }) {
  const name = <><Logo /> <span className="max-[359px]:sr-only">Sidequest</span></>
  return (
    <h1 className="text-lg font-bold tracking-[-0.01em]">
      {onOpen
        ? <button type="button" title="Home page" onClick={onOpen} className="flex items-center gap-2.5 rounded-lg">{name}</button>
        : <span className="flex items-center gap-2.5">{name}</span>}
    </h1>
  )
}
