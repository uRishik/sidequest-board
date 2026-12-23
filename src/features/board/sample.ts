import { addDays } from 'date-fns'
import { generateNKeysBetween } from 'fractional-indexing'
import type { Color, Comment, NewTask, Priority, SampleBoard, Status, Tag } from '@/data/types'
import { toDateValue } from '@/lib/dates'

/** A small game team mid-sprint: enough to try every feature at once. */

const TEAM: Record<string, Color> = {
  'Maya Torres': 'plum',
  'Jon Bell': 'blue',
  'Priya Nair': 'pink',
  'Theo Park': 'teal',
}
const LABELS: Record<string, Color> = { Bug: 'orange', Feature: 'blue', Design: 'plum', Audio: 'green' }

interface Sample {
  title: string
  status: Status
  priority?: Priority
  due?: number
  team?: string[]
  labels?: string[]
  description?: string
  comments?: string[]
}

const TASKS: Sample[] = [
  {
    title: 'Let players remap controls',
    status: 'todo',
    priority: 'high',
    due: 2,
    team: ['Jon Bell'],
    labels: ['Feature'],
    description: 'Keyboard and controller. Warn when two actions share a button, and offer a reset to defaults.',
  },
  { title: 'Draw the winter level background', status: 'todo', due: 6, team: ['Priya Nair'], labels: ['Design'] },
  { title: 'Record footsteps for snow and ice', status: 'todo', priority: 'low', labels: ['Audio'] },
  { title: 'Write store page copy', status: 'todo', due: 12, team: ['Maya Torres'] },
  {
    title: 'Save file is lost if the game crashes',
    status: 'in_progress',
    priority: 'high',
    due: -2,
    team: ['Jon Bell', 'Theo Park'],
    labels: ['Bug'],
    description: 'Write to a temporary file first, then swap it in. Keep the last three saves as a fallback.',
    comments: [
      'Reproduced it: force quit while the save icon is spinning.',
      'Swapping files fixes it on Windows. Mac still needs a test.',
    ],
  },
  {
    title: 'Make the double jump feel less floaty',
    status: 'in_progress',
    due: 0,
    team: ['Theo Park'],
    labels: ['Feature'],
    comments: ['Try stronger gravity on the way down only.'],
  },
  {
    title: 'Boss fight music, second phase',
    status: 'in_progress',
    due: 4,
    team: ['Maya Torres'],
    labels: ['Audio', 'Feature'],
  },
  {
    title: 'Color-blind friendly puzzle tiles',
    status: 'in_review',
    priority: 'high',
    due: 1,
    team: ['Priya Nair', 'Maya Torres'],
    labels: ['Design'],
    description:
      'Each color now has its own symbol. Please check it on a small screen.\nBackground: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color',
  },
  {
    title: 'Pause menu flickers on ultrawide screens',
    status: 'in_review',
    priority: 'low',
    team: ['Jon Bell'],
    labels: ['Bug', 'Design'],
  },
  {
    title: 'Pick a name for the main character',
    status: 'done',
    team: ['Maya Torres', 'Jon Bell', 'Priya Nair', 'Theo Park'],
    comments: ['Wren it is, three votes to one.'],
  },
  {
    title: 'Controller support on the title screen',
    status: 'done',
    due: -5,
    team: ['Theo Park'],
    labels: ['Feature'],
  },
]

/** The rows of a sample are saved in one go, so their ids keep them in order. */
const sortedIds = (count: number) => Array.from({ length: count }, () => crypto.randomUUID()).toSorted()

/** Built in the browser, so it can be on screen before the server has it. */
export function makeSampleBoard(): SampleBoard {
  const today = new Date()
  const at = (n: number) => new Date(today.getTime() + n).toISOString()
  const makeTags = (colors: Record<string, Color>): Tag[] => {
    const ids = sortedIds(Object.keys(colors).length)
    return Object.entries(colors).map(([name, color], n) => ({ id: ids[n]!, name, color, created_at: at(n) }))
  }
  const members = makeTags(TEAM)
  const labels = makeTags(LABELS)
  const idsOf = (tags: Tag[], names: string[] = []) => tags.filter((t) => names.includes(t.name)).map((t) => t.id)

  const positions = generateNKeysBetween(null, null, TASKS.length)
  const comments: Comment[] = []
  const commentIds = sortedIds(TASKS.reduce((count, sample) => count + (sample.comments?.length ?? 0), 0))
  const tasks = TASKS.map((sample, i): NewTask => {
    const id = crypto.randomUUID()
    for (const body of sample.comments ?? []) {
      comments.push({ id: commentIds[comments.length]!, task_id: id, body, created_at: at(comments.length) })
    }
    return {
      id,
      title: sample.title,
      description: sample.description ?? '',
      status: sample.status,
      priority: sample.priority ?? 'normal',
      due_date: sample.due === undefined ? null : toDateValue(addDays(today, sample.due)),
      position: positions[i]!,
      assigneeIds: idsOf(members, sample.team),
      labelIds: idsOf(labels, sample.labels),
    }
  })
  return { members, labels, tasks, comments }
}
