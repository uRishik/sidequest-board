import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { IconButton } from '@/components/Button'
import type { SampleBoard } from '@/data/types'
import type { Point } from '@/features/board/deal'
import { makeSampleBoard } from '@/features/board/sample'
import { useTheme } from '@/lib/theme'
import { Finish } from './Finish'
import { InTheBox } from './InTheBox'
import { Lid } from './Lid'
import { liftLid } from './liftLid'
import { Story } from './Story'
import { TwoTabs } from './TwoTabs'

const LINKS = [['#play', 'How it plays'], ['#box', 'In the box'], ['#tabs', 'Two tabs']]

/** The buttons that lead to the board. Each says which element it was, so the page can lift off from there. */
export interface WaysIn {
  /** False while the guest session is still being opened. */
  ready: boolean
  onDeal: (from: Element) => void
  onStartEmpty: (from: Element) => void
  /** Only for a guest who already has a board. */
  onReturn?: (from: Element) => void
}

interface HomeProps {
  ready: boolean
  onDeal: (board: SampleBoard, from: Point) => void
  onStartEmpty: () => void
  onReturn?: () => void
}

/** The way in: a board game that is unpacked as the page scrolls. */
export function Home({ ready, onDeal, onStartEmpty, onReturn }: HomeProps) {
  const [sample] = useState(makeSampleBoard)
  const { theme, toggle } = useTheme('home')

  const waysIn: WaysIn = {
    ready,
    onDeal: (from) => {
      const { left, top, width, height } = from.getBoundingClientRect()
      liftLid(from)
      onDeal(sample, { x: left + width / 2, y: top + height / 2 })
    },
    onStartEmpty: (from) => {
      liftLid(from)
      onStartEmpty()
    },
    onReturn: onReturn && ((from) => {
      liftLid(from)
      onReturn()
    }),
  }

  return (
    <div className="home relative">
      <header className="ground-lid absolute inset-x-0 top-0 z-10 !bg-transparent">
        <div className="home-width flex h-18 items-center gap-1">
          <Brand />
          <nav aria-label="On this page" className="ml-auto flex max-md:hidden">
            {LINKS.map(([href, text]) => <a key={href} href={href} className="rounded-lg px-3 py-2 text-md font-medium hover:bg-ink/10">{text}</a>)}
          </nav>
          <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} className="max-md:ml-auto" onClick={toggle}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
        </div>
      </header>
      <main>
        <Lid sample={sample} {...waysIn} />
        <Story sample={sample} />
        <InTheBox theme={theme} onToggleTheme={toggle} />
        <TwoTabs />
        <Finish {...waysIn} />
      </main>
    </div>
  )
}
