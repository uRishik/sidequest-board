export interface Point {
  x: number
  y: number
}

/** Deals every tile on the board from one spot, one after another, row by row. */
export function dealTiles(board: HTMLElement, from: Point): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const flights = [...board.querySelectorAll<HTMLElement>('[data-card]')]
    .map((tile) => ({ tile, spot: tile.getBoundingClientRect() }))
    .toSorted((a, b) => a.spot.top - b.spot.top || a.spot.left - b.spot.left)
    .map(({ tile, spot }, i) => {
      const x = from.x - spot.left - spot.width / 2
      const y = from.y - spot.top - spot.height / 2
      return tile.animate(
        [{ transform: `translate(${x}px, ${y}px) rotate(${i % 2 ? 14 : -14}deg)` }, { transform: 'none' }],
        { duration: 520, delay: i * 55, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.04)', fill: 'backwards' },
      )
    })
  board.dataset.dealing = ''
  void Promise.allSettled(flights.map((flight) => flight.finished)).then(() => delete board.dataset.dealing)
}
