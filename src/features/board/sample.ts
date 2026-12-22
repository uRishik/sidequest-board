import { addDays } from 'date-fns'
import { generateNKeysBetween } from 'fractional-indexing'
import * as api from '@/data/api'
import type { Color, NewTask, Priority, Status } from '@/data/types'
import { toDateValue } from '@/lib/dates'

/** A small game team mid-sprint: enough to try every feature at once. */

const TEAM: Record<string, Color> = { 'Maya Torres': 'plum', 'Jon Bell': 'blue', 'Priya Nair': 'orange', 'Theo Park': 'teal' }
const LABELS: Record<string, Color> = { Bug: 'red', Feature: 'blue', Design: 'pink', Audio: 'green' }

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
  { title: 'Let players remap controls', status: 'todo', priority: 'high', due: 2, team: ['Jon Bell'], labels: ['Feature'], description: 'Keyboard and controller. Warn when two actions share a button, and offer a reset to defaults.' },
  { title: 'Draw the winter level background', status: 'todo', due: 6, team: ['Priya Nair'], labels: ['Design'] },
  { title: 'Record footsteps for snow and ice', status: 'todo', priority: 'low', labels: ['Audio'] },
  { title: 'Write store page copy', status: 'todo', due: 12, team: ['Maya Torres'] },
  { title: 'Save file is lost if the game closes mid-save', status: 'in_progress', priority: 'high', due: -2, team: ['Jon Bell', 'Theo Park'], labels: ['Bug'], description: 'Write to a temporary file first, then swap it in. Keep the last three saves as a fallback.', comments: ['Reproduced it: close the window while the save icon is spinning.', 'Swapping files fixes it on Windows. Mac still needs a test.'] },
  { title: 'Make the double jump feel less floaty', status: 'in_progress', due: 0, team: ['Theo Park'], labels: ['Feature'], comments: ['Try stronger gravity on the way down only.'] },
  { title: 'Boss fight music, second phase', status: 'in_progress', due: 4, team: ['Maya Torres'], labels: ['Audio', 'Feature'] },
  { title: 'Color-blind friendly puzzle tiles', status: 'in_review', priority: 'high', due: 1, team: ['Priya Nair', 'Maya Torres'], labels: ['Design'], description: 'Each color now has its own symbol. Please check it on a small screen.' },
  { title: 'Pause menu flickers on ultrawide screens', status: 'in_review', priority: 'low', team: ['Jon Bell'], labels: ['Bug', 'Design'] },
  { title: 'Pick a name for the main character', status: 'done', team: ['Maya Torres', 'Jon Bell', 'Priya Nair', 'Theo Park'], comments: ['Wren won, five votes to two.'] },
  { title: 'Controller support on the title screen', status: 'done', due: -5, team: ['Theo Park'], labels: ['Feature'] },
]

export async function loadSampleBoard(): Promise<void> {
  const makeTags = async (table: api.TagTable, colors: Record<string, Color>) => {
    const tags = Object.entries(colors).map(([name, color]) => ({ id: crypto.randomUUID(), name, color }))
    for (const tag of tags) await api.createTag(table, tag)
    return new Map(tags.map((tag) => [tag.name, tag.id]))
  }
  const [team, labels] = await Promise.all([makeTags('members', TEAM), makeTags('labels', LABELS)])

  const today = new Date()
  const positions = generateNKeysBetween(null, null, TASKS.length)
  await Promise.all(
    TASKS.map(async (sample, i) => {
      const task: NewTask = {
        id: crypto.randomUUID(),
        title: sample.title,
        description: sample.description ?? '',
        status: sample.status,
        priority: sample.priority ?? 'normal',
        due_date: sample.due === undefined ? null : toDateValue(addDays(today, sample.due)),
        position: positions[i]!,
        assigneeIds: (sample.team ?? []).map((name) => team.get(name)!),
        labelIds: (sample.labels ?? []).map((name) => labels.get(name)!),
      }
      await api.createTask(task)
      for (const body of sample.comments ?? []) {
        await api.createComment({ id: crypto.randomUUID(), task_id: task.id, body })
      }
    }),
  )
}
