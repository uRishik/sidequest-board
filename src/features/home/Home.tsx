import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { IconButton } from '@/components/Button'
import type { SampleBoard } from '@/data/types'
import type { Point } from '@/features/board/deal'
import { makeSampleBoard } from '@/features/board/sample'
import { useGaze } from '@/features/cast/gaze'
import { useTheme } from '@/lib/theme'
import { Finish } from './Finish'
import { Opening } from './Opening'
import { Posters } from './Posters'
import { Story } from './Story'
import { TwoTabs } from './TwoTabs'

const LINKS = [
  ['#play', 'How it plays'],
  ['#box', 'In the box'],
  ['#tabs', 'Two tabs'],
]

/** The buttons that lead to the board. */
export interface WaysIn {
  /** This guest already has a board, so there is nothing to deal. */
  played: boolean
  /** False while the guest session is still being opened. */
  ready: boolean
  /** The tiles fly out of the element it is given. */
  onDeal: (from: Element) => void
  onStartEmpty: () => void
  onReturn: () => void
}

interface HomeProps extends Omit<WaysIn, 'onDeal'> {
  onDeal: (board: SampleBoard, from: Point) => void
}

/** The front door. Everyone who opens the link starts here. */
export function Home({ onDeal, ...rest }: HomeProps) {
  const [sample] = useState(makeSampleBoard)
  const { theme, toggle } = useTheme('home')
  useGaze()

  const waysIn: WaysIn = {
    ...rest,
    onDeal: (from) => {
      const { left, top, width, height } = from.getBoundingClientRect()
      onDeal(sample, { x: left + width / 2, y: top + height / 2 })
    },
  }

  return (
    <div className="home">
      <header className="home-bar">
        <div className="home-width flex h-18 items-center gap-1">
          <Brand />
          <nav aria-label="On this page" className="ml-auto flex max-md:hidden short:hidden">
            {LINKS.map(([href, text]) => (
              <a key={href} href={href} className="rounded-lg px-3 py-2 text-md font-semibold hover:bg-ink/10">
                {text}
              </a>
            ))}
          </nav>
          <IconButton
            label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            className="!text-ink max-md:ml-auto short:ml-auto"
            onClick={toggle}
          >
            {theme === 'dark' ? <Sun size={19} strokeWidth={2.4} /> : <Moon size={19} strokeWidth={2.4} />}
          </IconButton>
        </div>
      </header>
      <main>
        <Opening sample={sample} {...waysIn} />
        <Story sample={sample} />
        <Posters sample={sample} theme={theme} onToggleTheme={toggle} />
        <TwoTabs />
        <Finish {...waysIn} />
      </main>
    </div>
  )
}
