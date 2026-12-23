import { flushSync } from 'react-dom'
import { prefersStill } from './motion'

const PAPERS = ['yellow', 'cobalt', 'pink', 'green']
const RISE = { duration: 340, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' } as const
const SETTLE = { duration: 460, easing: 'cubic-bezier(0.6, 0, 0.15, 1)', fill: 'both' } as const

/**
 * The cut between the two pages. Four strips of paper rise and cover the
 * screen, the page changes behind them, and each strip folds up into the head
 * of its own column. On the way home there are no columns, so they fly off.
 */
export async function changeScene(change: () => void): Promise<void> {
  if (prefersStill() || document.querySelector('.curtain')) return change()
  const curtain = document.createElement('div')
  curtain.className = 'curtain'
  const strips = PAPERS.map((paper, i) => {
    const strip = document.createElement('i')
    strip.dataset.paper = paper
    strip.style.left = `${i * 25}%`
    curtain.append(strip)
    return strip
  })
  document.body.append(curtain)

  try {
    await Promise.all(
      strips.map(
        (strip, i) =>
          strip.animate([{ transform: 'translateY(101%)' }, { transform: 'none' }], { ...RISE, delay: i * 55 })
            .finished,
      ),
    )
    flushSync(change)
    // From here the tiles being dealt pass in front.
    curtain.dataset.open = ''
    const heads = [...document.querySelectorAll('.column-head')].map((head) => head.getBoundingClientRect())
    const own = strips.map((strip) => strip.getBoundingClientRect())
    await Promise.all(
      strips.map((strip, i) => {
        const head = heads[i]
        const from = own[i]!
        const to = head
          ? `translate(${head.left - from.left}px, ${head.top}px) scale(${head.width / from.width}, ${head.height / from.height})`
          : 'translateY(-101%)'
        return strip.animate([{ transform: 'none' }, { transform: to }], { ...SETTLE, delay: i * 45 }).finished
      }),
    )
  } finally {
    curtain.remove()
  }
}
