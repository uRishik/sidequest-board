import type { Ref } from 'react'
import type { Color } from '@/data/types'

/** A pawn, standing on the point (0, 0) of the drawing around it. */
export function Pawn({ tone, ref, className }: { tone: Color; ref?: Ref<SVGGElement>; className?: string }) {
  return (
    <g ref={ref} data-tone={tone} className={className}>
      <ellipse cx="3" cy="2" rx="22" ry="7" fill="#0b1036" opacity="0.18" />
      <path d="M-19-7v5a19 7 0 0 0 38 0v-5z" className="pawn-side" />
      <path d="M-19-7C-19-14-8-15-7-36H7C8-15 19-14 19-7a19 6 0 0 1-38 0z" className="pawn-body" />
      <path d="M7-36C8-15 19-14 19-7a19 6 0 0 1-15 5.9C8-9 3-20 2-36z" className="pawn-shade" />
      <circle cy="-44" r="14" className="pawn-body" />
      <path d="M5-57a14 14 0 0 1-3 27A18 18 0 0 0 5-57z" className="pawn-shade" />
      <ellipse cx="-5" cy="-50" rx="3.5" ry="2.5" fill="#fff" opacity="0.75" transform="rotate(-30 -5 -50)" />
    </g>
  )
}
