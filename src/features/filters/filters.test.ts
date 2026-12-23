import { describe, expect, it } from 'vitest'
import type { Task } from '@/data/types'
import { dueText, urgencyOf } from '@/lib/dates'
import { isFiltering, matches, NO_FILTERS, readFilters, UNASSIGNED, writeFilters, type Filters } from './filters'

const today = new Date(2026, 11, 21, 23, 30)

const task = (over: Partial<Task> = {}): Task => ({
  id: 't',
  title: 'Fix the save file',
  description: '',
  status: 'todo',
  priority: 'normal',
  due_date: null,
  position: 'a0',
  created_at: '',
  updated_at: '',
  assigneeIds: ['maya'],
  labelIds: ['bug'],
  commentCount: 0,
  ...over,
})
const match = (filters: Partial<Filters>, over?: Partial<Task>) =>
  matches(task(over), { ...NO_FILTERS, ...filters }, today)

describe('matches', () => {
  it('finds every search word in the title, in any order and case', () => {
    expect(match({ query: 'SAVE fix' })).toBe(true)
    expect(match({ query: 'save menu' })).toBe(false)
  })

  it('widens within one filter and narrows across filters', () => {
    expect(match({ labels: ['bug', 'art'] })).toBe(true)
    expect(match({ labels: ['bug'], assignees: ['jon'] })).toBe(false)
  })

  it('can look for tasks nobody owns', () => {
    expect(match({ assignees: [UNASSIGNED] }, { assigneeIds: [] })).toBe(true)
    expect(match({ assignees: [UNASSIGNED] })).toBe(false)
  })

  it('never calls a finished task overdue', () => {
    expect(match({ due: 'overdue' }, { due_date: '2026-12-01' })).toBe(true)
    expect(match({ due: 'overdue' }, { due_date: '2026-12-01', status: 'done' })).toBe(false)
  })
})

describe('due dates', () => {
  it.each([
    ['2026-12-19', 'overdue', '2 days overdue'],
    ['2026-12-20', 'overdue', '1 day overdue'],
    ['2026-12-21', 'today', 'Due today'],
    ['2026-12-22', 'soon', 'Due tomorrow'],
    ['2026-12-24', 'soon', 'Due in 3 days'],
    ['2026-12-25', 'later', 'Dec 25'],
    ['2027-01-04', 'later', 'Jan 4, 2027'],
  ])('%s is %s and reads "%s", even late in the evening', (due_date, urgency, text) => {
    expect(urgencyOf(task({ due_date }), today)).toBe(urgency)
    expect(dueText(task({ due_date }), today)).toBe(text)
  })
})

describe('filters in the address bar', () => {
  it('survive a round trip', () => {
    const filters: Filters = {
      query: 'save, file',
      priorities: ['high'],
      assignees: ['maya', UNASSIGNED],
      labels: ['bug'],
      due: 'soon',
    }
    const params = new URLSearchParams('task=1')
    writeFilters(params, filters)
    expect(readFilters(new URLSearchParams(params.toString()))).toEqual(filters)
    expect(params.get('task')).toBe('1')
    writeFilters(params, NO_FILTERS)
    expect(params.toString()).toBe('task=1')
  })

  it('ignore values that make no sense', () => {
    expect(isFiltering(readFilters(new URLSearchParams('priority=urgent&due=never')))).toBe(false)
  })
})
