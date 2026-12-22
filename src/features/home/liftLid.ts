import { prefersStill } from '@/lib/motion'

/** Lifts the home page off like the lid of a box, with the board already set up underneath. */
export function liftLid(from: Element | null): void {
  const ground = from?.closest('[class*="ground-"]')
  if (!ground || prefersStill()) return
  const lid = document.createElement('div')
  lid.className = 'lid'
  lid.style.background = getComputedStyle(ground).backgroundColor
  document.body.append(lid)
  const lift = lid.animate([{ transform: 'none' }, { transform: 'translateY(-106%)' }], { duration: 640, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' })
  void lift.finished.catch(() => {}).then(() => lid.remove())
}
