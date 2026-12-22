import { describe, expect, it } from 'vitest'
import { compareTasks, planMove, topPosition } from './ordering'

const column = (...positions: string[]) =>
  positions.map((position, i) => ({ id: `t${i}`, position, created_at: `2026-01-0${i + 1}` }))

function orderAfter(tasks: ReturnType<typeof column>, movedId: string, afterId: string | null) {
  const changes = new Map(planMove(tasks, movedId, afterId).map((c) => [c.id, c.position]))
  return tasks
    .map((t) => ({ ...t, position: changes.get(t.id) ?? t.position }))
    .sort(compareTasks)
    .map((t) => t.id)
}

describe('planMove', () => {
  const tasks = column('a0', 'a1', 'a2', 'a3')

  it.each([
    ['to the top', 't2', null, ['t2', 't0', 't1', 't3']],
    ['to the bottom', 't0', 't3', ['t1', 't2', 't3', 't0']],
    ['down by one', 't0', 't1', ['t1', 't0', 't2', 't3']],
    ['up by one', 't3', 't1', ['t0', 't1', 't3', 't2']],
  ])('moves a card %s by writing one row', (_name, moved, after, expected) => {
    expect(planMove(tasks, moved, after)).toHaveLength(1)
    expect(orderAfter(tasks, moved, after)).toEqual(expected)
  })

  it('places a card that comes from another column', () => {
    const [change] = planMove(tasks, 'new', 't1')
    expect(change!.position > 'a1' && change!.position < 'a2').toBe(true)
  })

  it('works in an empty column', () => {
    expect(planMove([], 'new', null)).toEqual([{ id: 'new', position: 'a0' }])
  })

  it('re-keys the column when two cards share a position', () => {
    const clash = column('a0', 'a0', 'a1')
    expect(orderAfter(clash, 't2', 't0')).toEqual(['t0', 't2', 't1'])
  })

  it('never runs out of room between two cards', () => {
    let grown = column('a0', 'a1')
    for (let i = 0; i < 500; i++) {
      const id = `n${i}`
      const [change] = planMove(grown, id, 't0')
      grown = [...grown, { id, position: change!.position, created_at: '2026-02-01' }].sort(compareTasks)
      expect(grown[1]!.id).toBe(id)
    }
    // The database allows 200 characters.
    expect(Math.max(...grown.map((t) => t.position.length))).toBeLessThan(200)
  })
})

it('puts a new task above everything else', () => {
  expect(topPosition(column('a0', 'a1')) < 'a0').toBe(true)
  expect(topPosition([])).toBe('a0')
})
