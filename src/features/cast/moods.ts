import type { Color, Status } from '@/data/types'

/** Paper the cast is cut from. Never dimmed: only the tables behind it change with the theme. */
export const INK = '#15123a'
export const PAPER = {
  yellow: '#ffc21f',
  cobalt: '#2f4bff',
  pink: '#ff9ccd',
  green: '#16c784',
  tomato: '#ff4b33',
  sky: '#8fd0ff',
  white: '#ffffff',
} as const
export type Paper = keyof typeof PAPER
/** What a whole scene can be painted in. */
export type Ground = Paper | 'ink'

export type Hairdo = 'bob' | 'long' | 'bun' | 'curls' | 'spikes' | 'beret'

/** Which paper each piece of a face is cut from. */
export interface Look {
  /** The side of the face that carries the nose, and the side behind it. */
  near: Paper
  far: Paper
  hair: Paper
  hairdo: Hairdo
  accent: Paper
  iris: Paper
  shirt: Paper
}

export type Part =
  | 'hairBack'
  | 'neck'
  | 'body'
  | 'ear'
  | 'ring'
  | 'headFar'
  | 'headNear'
  | 'cheek'
  | 'fringe'
  | 'tuft'
  | 'eyeNear'
  | 'eyeFar'
  | 'lidNear'
  | 'lidFar'
  | 'starNear'
  | 'starFar'
  | 'browNear'
  | 'browFar'
  | 'lipTop'
  | 'lipLow'
  | 'grin'

/** Where a piece lies: across, down, turned (degrees), stretched across, stretched down. */
type Spot = [x: number, y: number, turn: number, wide: number, tall: number]
type Spots = Partial<Record<Part, Spot>>

/** The face at rest. A mood only lists the pieces it moves. */
const REST: Record<Part, Spot> = {
  hairBack: [0, 0, 0, 1, 1],
  neck: [0, 196, 0, 1, 1],
  body: [0, 268, 0, 1, 1],
  ear: [-138, 10, 0, 1, 1],
  ring: [-160, 66, 0, 1, 1],
  headFar: [0, 0, 0, 1, 1],
  headNear: [0, 0, 0, 1, 1],
  cheek: [-84, 70, 0, 1, 1],
  fringe: [-30, -110, -14, 1, 1],
  tuft: [40, -80, 0, 1, 1],
  eyeNear: [-66, -14, -4, 1, 1],
  eyeFar: [84, -34, 0, 1, 1],
  lidNear: [-66, -4, 0, 0, 0],
  lidFar: [84, -22, 0, 0, 0],
  starNear: [-66, -14, -60, 0, 0],
  starFar: [84, -34, 60, 0, 0],
  browNear: [-66, -72, -6, 1, 1],
  browFar: [84, -94, 8, 1, 1],
  lipTop: [-10, 112, 0, 1, 1],
  lipLow: [-10, 112, 0, 1, 1],
  grin: [-6, 90, 0, 0, 0],
}

/** Makes room for a grin. */
const NO_LIPS: Spots = { lipTop: [-4, 82, 0, 0, 0], lipLow: [-4, 82, 0, 0, 0] }
/** The whole head cut the other way round, so the nose points left. */
const TURNED: Spots = {
  headFar: [0, 0, 0, -1, 1],
  headNear: [0, 0, 0, -1, 1],
  ear: [138, 10, 180, 1, 1],
  ring: [160, 66, 0, 1, 1],
}

const MOODS = {
  asleep: {
    eyeNear: [-66, 0, 8, 1, 0],
    eyeFar: [84, -16, -6, 1, 0],
    lidNear: [-66, -4, 6, 1, 1],
    lidFar: [84, -22, -6, 1, 1],
    browNear: [-70, -58, 10, 1, 1],
    browFar: [84, -66, -10, 1, 1],
    lipTop: [-22, 116, 0, 0.5, 0.6],
    lipLow: [-22, 116, 0, 0.5, 0.7],
    fringe: [-24, -104, -18, 1.1, 1.05],
    tuft: [70, -92, 34, 1, 1],
  },
  awake: {
    eyeNear: [-66, -14, -6, 1.12, 1.2],
    eyeFar: [86, -40, 0, 1.2, 1.2],
    browNear: [-66, -92, -12, 1.05, 1],
    browFar: [86, -112, 14, 1, 1],
    lipTop: [-14, 112, -6, 0.9, 0.8],
    lipLow: [-6, 111, -6, 0.9, 0.7],
    fringe: [-40, -118, -30, 1, 0.92],
    tuft: [30, -112, -14, 1.1, 1.1],
  },
  unsure: {
    ...TURNED,
    eyeNear: [70, -12, 6, 1, 0.62],
    eyeFar: [-80, -40, 0, 1.15, 1.15],
    browNear: [70, -50, 14, 1, 1],
    browFar: [-82, -122, -20, 1.1, 1],
    cheek: [84, 72, 0, 1, 1],
    lipTop: [22, 118, 10, 0.8, 0.6],
    lipLow: [4, 121, 10, 0.8, 0.6],
    fringe: [30, -112, 20, 1, 1],
    tuft: [-60, -88, -90, 1.1, 1.1],
  },
  surprised: {
    ...TURNED,
    eyeNear: [68, -22, 0, 1.15, 1.5],
    eyeFar: [-78, -30, 0, 1.35, 1.35],
    browNear: [66, -112, 8, 1, 1],
    browFar: [-82, -118, -12, 1, 1],
    cheek: [92, 80, 0, 0.9, 0.9],
    lipTop: [8, 108, 0, 0.62, 1.2],
    lipLow: [8, 107, 0, 0.62, 1.3],
    fringe: [24, -140, 10, 1.02, 0.9],
    tuft: [-70, -144, -100, 0.9, 0.9],
  },
  pleased: {
    ...NO_LIPS,
    eyeNear: [-66, -30, -8, 1, 0.9],
    eyeFar: [84, -46, 0, 1, 1],
    browNear: [-66, -96, -10, 1, 1],
    browFar: [84, -110, 14, 1, 1],
    grin: [-4, 78, -4, 1.12, 1.1],
    cheek: [-104, 58, 0, 0.8, 0.8],
    fringe: [-34, -116, -10, 1, 1],
    tuft: [58, -110, 14, 1.1, 1.1],
  },
  starry: {
    ...NO_LIPS,
    eyeNear: [-66, -20, 0, 0, 0],
    eyeFar: [84, -34, 0, 0, 0],
    starNear: [-64, -20, -10, 1.2, 1.2],
    starFar: [82, -34, 12, 1.05, 1.05],
    browNear: [-64, -100, -10, 1, 1],
    browFar: [84, -108, 14, 1, 1],
    grin: [-2, 78, 4, 1.15, 1.2],
    cheek: [-106, 62, 0, 0.8, 0.8],
    fringe: [-26, -112, -22, 1.05, 1.05],
    tuft: [44, -128, 4, 1.15, 1.15],
  },
} satisfies Record<string, Spots>

export type Mood = keyof typeof MOODS
export const PARTS = Object.keys(REST) as Part[]

export function spotOf(mood: Mood, part: Part): string {
  const [x, y, turn, wide, tall] = (MOODS[mood] as Spots)[part] ?? REST[part]
  return `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${wide}, ${tall})`
}

/** The colour of each column, on the board and everywhere it is talked about. */
export const STATUS_PAPER: Record<Status, Paper> = {
  todo: 'yellow',
  in_progress: 'cobalt',
  in_review: 'pink',
  done: 'green',
}

/** Who stands under each column: how they feel about its tasks, and what they are cut from. */
export const COLUMN_CAST: Record<Status, { mood: Mood; look: Look }> = {
  todo: {
    mood: 'asleep',
    look: {
      near: 'pink',
      far: 'cobalt',
      hair: 'tomato',
      hairdo: 'bob',
      accent: 'green',
      iris: 'green',
      shirt: 'yellow',
    },
  },
  in_progress: {
    mood: 'awake',
    look: {
      near: 'yellow',
      far: 'pink',
      hair: 'tomato',
      hairdo: 'spikes',
      accent: 'green',
      iris: 'cobalt',
      shirt: 'cobalt',
    },
  },
  in_review: {
    mood: 'unsure',
    look: {
      near: 'cobalt',
      far: 'yellow',
      hair: 'green',
      hairdo: 'beret',
      accent: 'white',
      iris: 'tomato',
      shirt: 'pink',
    },
  },
  done: {
    mood: 'pleased',
    look: {
      near: 'pink',
      far: 'yellow',
      hair: 'cobalt',
      hairdo: 'curls',
      accent: 'tomato',
      iris: 'cobalt',
      shirt: 'green',
    },
  },
}

/** One for every colour a teammate can have. */
export const TEAM: Record<Color, Look> = {
  blue: {
    near: 'pink',
    far: 'yellow',
    hair: 'cobalt',
    hairdo: 'bob',
    accent: 'tomato',
    iris: 'cobalt',
    shirt: 'cobalt',
  },
  orange: {
    near: 'yellow',
    far: 'pink',
    hair: 'tomato',
    hairdo: 'curls',
    accent: 'green',
    iris: 'green',
    shirt: 'tomato',
  },
  green: {
    near: 'sky',
    far: 'yellow',
    hair: 'green',
    hairdo: 'spikes',
    accent: 'tomato',
    iris: 'tomato',
    shirt: 'green',
  },
  plum: { near: 'cobalt', far: 'pink', hair: 'yellow', hairdo: 'bun', accent: 'white', iris: 'tomato', shirt: 'white' },
  teal: { near: 'yellow', far: 'green', hair: 'sky', hairdo: 'beret', accent: 'pink', iris: 'cobalt', shirt: 'tomato' },
  pink: { near: 'green', far: 'cobalt', hair: 'pink', hairdo: 'long', accent: 'yellow', iris: 'tomato', shirt: 'pink' },
  yellow: {
    near: 'tomato',
    far: 'sky',
    hair: 'yellow',
    hairdo: 'spikes',
    accent: 'white',
    iris: 'cobalt',
    shirt: 'yellow',
  },
  red: { near: 'pink', far: 'sky', hair: 'tomato', hairdo: 'bun', accent: 'green', iris: 'green', shirt: 'tomato' },
}
