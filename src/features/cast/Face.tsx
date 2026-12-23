import { memo, type CSSProperties, type ReactNode } from 'react'
import clsx from 'clsx'
import { INK, PAPER, PARTS, spotOf, type Hairdo, type Look, type Mood, type Part } from './moods'

const star = (
  <path
    d="M0-50 14-17 50-14 23 10 31 45 0 26-31 45-23 10-50-14-14-17Z"
    fill={PAPER.yellow}
    stroke={INK}
    strokeWidth="7"
    strokeLinejoin="round"
  />
)

/** What each hairdo puts behind the head, over the forehead and on top. */
const HAIRDOS: Record<Hairdo, { back: string; fringe: string; tuft: string }> = {
  bob: {
    back: 'M-150-40A150 150 0 0 1 150-40V150H-150Z',
    fringe: 'M-120 0A120 120 0 0 1 120 0Z',
    tuft: 'M0 0V-92A92 92 0 0 1 92 0Z',
  },
  long: {
    back: 'M-158-40A158 158 0 0 1 158-40V330H-158Z',
    fringe: 'M-126 4A126 126 0 0 1 126 4L94-14 62 10 30-14-4 10-38-14-72 10-100-14Z',
    tuft: 'M0 0V-60A60 60 0 0 1 60 0Z',
  },
  bun: {
    back: 'M-146-40A146 146 0 0 1 146-40V30H-146Z',
    fringe: 'M-120 0A120 120 0 0 1 120 0Z',
    tuft: 'M-26-96A56 56 0 1 1 86-96 56 56 0 1 1-26-96Z',
  },
  curls: {
    back: 'M-120-150A46 46 0 0 0-172-80 46 46 0 0 0-178-4 46 46 0 0 0-168 72 46 46 0 0 0-96 128H96A46 46 0 0 0 168 72 46 46 0 0 0 178-4 46 46 0 0 0 172-80 46 46 0 0 0 120-150Z',
    fringe:
      'M-122 2A40 40 0 0 1-112-68 42 42 0 0 1-52-110 46 46 0 0 1 28-118 44 44 0 0 1 96-82 42 42 0 0 1 122 2 32 32 0 0 1 66 6 36 36 0 0 1 4 6 36 36 0 0 1-60 6 32 32 0 0 1-122 2Z',
    tuft: 'M-6-34A38 38 0 1 1 70-34 38 38 0 1 1-6-34Z',
  },
  spikes: {
    back: 'M-146-40A146 146 0 0 1 146-40V20H-146Z',
    fringe: 'M-122 2-142-62-92-52-88-124-38-86 0-150 36-88 92-122 92-54 142-66 122 2Z',
    tuft: 'M0 0 30-88 74-14Z',
  },
  beret: {
    back: 'M-146-40A146 146 0 0 1 146-40V96H-146Z',
    fringe: 'M-154-2C-176-92-70-128-6-126L2-158 22-154 18-124C112-116 184-62 150-2 96 18-100 18-154-2Z',
    tuft: 'M0 0V-50A50 50 0 0 1 50 0Z',
  },
}

/** Every piece, drawn around its own middle. */
const cut = (look: Look): Record<Part, ReactNode> => {
  const near = PAPER[look.near]
  const far = PAPER[look.far]
  const hair = PAPER[look.hair]
  const accent = PAPER[look.accent]
  const hairdo = HAIRDOS[look.hairdo]
  const stripe = look.shirt === 'cobalt' || look.shirt === 'tomato' ? PAPER.white : INK
  return {
    hairBack: <path d={hairdo.back} fill={hair} />,
    neck: (
      <>
        <path d="M-46-50H46V34Q0 62-46 34Z" fill={far} />
        <path d="M-46-50H46L-46 24Z" fill={INK} opacity="0.22" />
      </>
    ),
    body: (
      <>
        <path d="M-185 150C-180 40-80 40-60-30H60C80 40 180 40 185 150V260H-185Z" fill={PAPER[look.shirt]} />
        <path
          d="M-122 38Q0 78 122 38L148 62Q0 108-148 62ZM-166 88Q0 138 166 88L178 116Q0 168-178 116ZM-185 146Q0 198 185 146V178Q0 230-185 178Z"
          fill={stripe}
        />
      </>
    ),
    ear: (
      <>
        <path d="M0-38A38 38 0 0 0 0 38Z" fill={far} />
        <path d="M-6-18A18 18 0 0 0-6 18Z" fill={INK} />
      </>
    ),
    ring: <circle r="17" fill={accent} />,
    headFar: <path d="M-60-170H20A120 120 0 0 1 140-50V40L62 176H-22Z" fill={far} />,
    headNear: (
      <path
        d="M6-170H-22A118 118 0 0 0-140-52V58A118 118 0 0 0-22 176H4L22 140 38 116 24 98 42 76 26 58 78 44 16-52Z"
        fill={near}
      />
    ),
    cheek: <circle r="26" fill={accent} />,
    // A beret goes with the shirt, not with the hair.
    fringe: <path d={hairdo.fringe} fill={look.hairdo === 'beret' ? PAPER[look.shirt] : hair} />,
    tuft: <path d={hairdo.tuft} fill={hair} />,
    eyeNear: (
      <g className="eye">
        <path d="M-58 0Q0-58 58 0 0 58-58 0Z" fill={INK} />
        <path d="M-46 0Q0-42 46 0 0 42-46 0Z" fill={PAPER.white} />
        <g className="pupil">
          <circle r="19" fill={PAPER[look.iris]} />
          <circle r="10" fill={INK} />
        </g>
      </g>
    ),
    eyeFar: (
      <g className="eye">
        <circle r="42" fill={INK} />
        <circle r="33" fill={PAPER.white} />
        <g className="pupil">
          <circle r="17" fill={INK} />
          <circle cx="6" cy="-6" r="5" fill={PAPER.white} />
        </g>
      </g>
    ),
    lidNear: (
      <path d="M-54-6Q0 34 54-6L50 10Q0 50-50 10ZM-34 20l-12 22 14-6zM0 28l-4 26 12-6zM34 20l8 24-18-14z" fill={INK} />
    ),
    lidFar: <path d="M-42-6Q0 28 42-6L38 9Q0 43-38 9ZM-20 18l-8 22 14-8zM20 18l12 20-20-8z" fill={INK} />,
    starNear: star,
    starFar: star,
    browNear: <path d="M-54 10Q0-34 54 10L48 24Q0-10-48 24Z" fill={INK} />,
    browFar: <path d="M-40-8H40V8H-40Z" fill={INK} />,
    lipTop: <path d="M-52 0Q-26-36 0-16 26-36 52 0Z" fill={PAPER.tomato} />,
    lipLow: <path d="M-52-1A52 42 0 0 0 52-1Z" fill={PAPER.tomato} />,
    grin: (
      <>
        <path d="M-78 0H78A78 66 0 0 1-78 0Z" fill={INK} />
        <path d="M-66 0H66Q64 22 54 30H-54Q-64 22-66 0Z" fill={PAPER.white} />
        <path d="M-34 0V30M0 0V30M34 0V30" stroke={INK} strokeWidth="5" />
      </>
    ),
  }
}

/** Which way each piece flies when the portrait comes apart: evenly round the clock. */
const AWAY = PARTS.map((_, n) => ({
  '--n': n,
  '--away-x': Math.round(Math.cos(n * 2.4) * 100),
  '--away-y': Math.round(Math.sin(n * 2.4) * 100),
}))

interface FaceProps {
  mood: Mood
  look: Look
  className?: string
}

/**
 * A portrait from twenty-one pieces of cut paper. It shows a face from the
 * front and from the side at once, and a change of mood slides the same pieces
 * into a new arrangement.
 */
export const Face = memo(function Face({ mood, look, className }: FaceProps) {
  const pieces = cut(look)
  return (
    <svg viewBox="-200 -250 400 640" aria-hidden data-mood={mood} className={clsx('face', className)}>
      {PARTS.map((part, n) => (
        <g key={part} className="piece" style={{ transform: spotOf(mood, part), ...AWAY[n] } as CSSProperties}>
          <g className="fly">{pieces[part]}</g>
        </g>
      ))}
    </svg>
  )
})
