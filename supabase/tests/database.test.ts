import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDatabase, GUEST_A, GUEST_B } from './harness'

type Database = Awaited<ReturnType<typeof createDatabase>>
let db: Database

const uuid = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const TASK_A = uuid(1)
const MEMBER_A = uuid(2)
const LABEL_A = uuid(3)
const TASK_B = uuid(11)
const MEMBER_B = uuid(12)
const LABEL_B = uuid(13)

beforeEach(async () => {
  db = await createDatabase()
  for (const [guest, task, member, label] of [
    [GUEST_A, TASK_A, MEMBER_A, LABEL_A],
    [GUEST_B, TASK_B, MEMBER_B, LABEL_B],
  ] as const) {
    await db.as(guest, `insert into tasks (id, title) values ($1, 'Task')`, [task])
    await db.as(guest, `insert into members (id, name, color) values ($1, 'Maya', 'blue')`, [member])
    await db.as(guest, `insert into labels (id, name, color) values ($1, 'Bug', 'red')`, [label])
    await db.as(guest, `insert into comments (task_id, body) values ($1, 'Private note')`, [task])
  }
})

afterEach(() => db.admin.close())

const TABLES = ['tasks', 'members', 'labels', 'task_assignees', 'task_labels', 'comments', 'activity']

describe('guest isolation', () => {
  it('protects every table in the public schema with RLS', async () => {
    const { rows } = await db.admin.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'`,
    )
    expect(rows.map((r) => r.relname).sort()).toEqual([...TABLES].sort())
    expect(rows.every((r) => r.relrowsecurity)).toBe(true)
  })

  it.each(TABLES)('shows a guest only their own rows in %s', async (table) => {
    await db.as(GUEST_B, `insert into task_assignees (task_id, member_id) values ($1, $2)`, [TASK_B, MEMBER_B])
    await db.as(GUEST_B, `insert into task_labels (task_id, label_id) values ($1, $2)`, [TASK_B, LABEL_B])
    const owners = await db.as<{ user_id: string }>(GUEST_B, `select distinct user_id from ${table}`)
    expect(owners.rows).toEqual([{ user_id: GUEST_B }])
    const leaked = await db.as(GUEST_A, `select 1 from ${table} where user_id = $1`, [GUEST_B])
    expect(leaked.rows).toHaveLength(0)
  })

  it("cannot change or delete another guest's task", async () => {
    const update = await db.as(GUEST_A, `update tasks set title = 'hacked' where id = $1`, [TASK_B])
    const remove = await db.as(GUEST_A, `delete from tasks where id = $1`, [TASK_B])
    expect([update.affectedRows, remove.affectedRows]).toEqual([0, 0])
    const { rows } = await db.as(GUEST_B, `select title from tasks`)
    expect(rows).toEqual([{ title: 'Task' }])
  })

  it('cannot create a task for someone else or give one away', async () => {
    await expect(
      db.as(GUEST_A, `insert into tasks (title, user_id) values ('x', $1)`, [GUEST_B]),
    ).rejects.toThrow(/permission denied/)
    await expect(
      db.as(GUEST_A, `update tasks set user_id = $1 where id = $2`, [GUEST_B, TASK_A]),
    ).rejects.toThrow(/permission denied/)
  })

  it("cannot attach anything to, or borrow anything from, another guest's board", async () => {
    const attempts: [string, unknown[]][] = [
      [`insert into comments (task_id, body) values ($1, 'hi')`, [TASK_B]],
      [`insert into task_assignees (task_id, member_id) values ($1, $2)`, [TASK_B, MEMBER_A]],
      [`insert into task_assignees (task_id, member_id) values ($1, $2)`, [TASK_A, MEMBER_B]],
      [`insert into task_labels (task_id, label_id) values ($1, $2)`, [TASK_A, LABEL_B]],
    ]
    for (const [sql, params] of attempts) {
      await expect(db.as(GUEST_A, sql, params)).rejects.toThrow(/foreign key/)
    }
  })

  it('gives a request without a session nothing at all', async () => {
    for (const table of TABLES) {
      await expect(db.withoutSession(`select * from ${table}`)).rejects.toThrow(/permission denied/)
    }
    await expect(db.withoutSession(`select create_task($1, 'x')`, [uuid(99)])).rejects.toThrow(/permission denied/)
  })

  it('lets a guest listen only to their own live channel', async () => {
    const listen = (guest: string, topic: string) =>
      db.admin.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('realtime.topic', $2, true)`, [guest, topic])
        await tx.exec('set local role authenticated')
        return (await tx.query('select 1 from realtime.messages limit 1')).rows.length
      })
    expect(await listen(GUEST_A, `board:${GUEST_A}`)).toBe(1)
    expect(await listen(GUEST_A, `board:${GUEST_B}`)).toBe(0)
  })

  it('sends no task content over the live channel', async () => {
    const { rows } = await db.admin.query<{ payload: object }>('select distinct payload from realtime.messages')
    for (const { payload } of rows) expect(Object.keys(payload)).toEqual(['table'])
  })
})

describe('activity log', () => {
  const history = async (guest = GUEST_A, task = TASK_A) =>
    (
      await db.as<{ kind: string; old_value: string | null; new_value: string | null }>(
        guest,
        `select kind, old_value, new_value from activity where task_id = $1 order by id`,
        [task],
      )
    ).rows

  it('records status changes and edits, one entry per changed field', async () => {
    await db.as(GUEST_A, `update tasks set status = 'in_progress' where id = $1`, [TASK_A])
    await db.as(GUEST_A, `update tasks set priority = 'high', description = 'More' where id = $1`, [TASK_A])
    expect(await history()).toEqual([
      { kind: 'created', old_value: null, new_value: 'todo' },
      { kind: 'status', old_value: 'todo', new_value: 'in_progress' },
      { kind: 'description', old_value: null, new_value: null },
      { kind: 'priority', old_value: 'normal', new_value: 'high' },
    ])
  })

  it('stays quiet when a card is only reordered', async () => {
    await db.as(GUEST_A, `update tasks set position = 'a5' where id = $1`, [TASK_A])
    expect(await history()).toHaveLength(1)
  })

  it('keeps the name of a member or label that is later deleted', async () => {
    await db.as(GUEST_A, `insert into task_assignees (task_id, member_id) values ($1, $2)`, [TASK_A, MEMBER_A])
    await db.as(GUEST_A, `insert into task_labels (task_id, label_id) values ($1, $2)`, [TASK_A, LABEL_A])
    await db.as(GUEST_A, `delete from members where id = $1`, [MEMBER_A])
    await db.as(GUEST_A, `delete from labels where id = $1`, [LABEL_A])
    expect((await history()).slice(1)).toEqual([
      { kind: 'assignee_added', old_value: null, new_value: 'Maya' },
      { kind: 'label_added', old_value: null, new_value: 'Bug' },
      { kind: 'assignee_removed', old_value: 'Maya', new_value: null },
      { kind: 'label_removed', old_value: 'Bug', new_value: null },
    ])
  })

  it('cannot be written, edited or erased by a guest', async () => {
    for (const sql of [
      `insert into activity (task_id, user_id, kind) values ('${TASK_A}', '${GUEST_A}', 'created')`,
      `update activity set new_value = 'done'`,
      `delete from activity`,
    ]) {
      await expect(db.as(GUEST_A, sql)).rejects.toThrow(/permission denied/)
    }
  })
})

describe('data rules', () => {
  it.each([
    ['a blank title', `insert into tasks (title) values ('   ')`],
    ['an unknown status', `insert into tasks (title, status) values ('x', 'blocked')`],
    ['an unknown priority', `insert into tasks (title, priority) values ('x', 'urgent')`],
    ['a blank comment', `insert into comments (task_id, body) values ('${TASK_A}', ' ')`],
    ['a duplicate label name', `insert into labels (name, color) values (' bug', 'blue')`],
  ])('rejects %s', async (_name, sql) => {
    await expect(db.as(GUEST_A, sql)).rejects.toThrow(/violates (check|unique) constraint/)
  })

  it('create_task saves the task, assignees and labels together or not at all', async () => {
    const create = (id: string, label: string) =>
      db.as(GUEST_A, `select create_task(p_id => $1, p_title => 'New', p_assignee_ids => $2, p_label_ids => $3)`, [
        id, [MEMBER_A], [label],
      ])

    await create(uuid(50), LABEL_A)
    const saved = await db.as(GUEST_A, `select kind from activity where task_id = $1`, [uuid(50)])
    expect(saved.rows).toEqual([{ kind: 'created' }])

    await expect(create(uuid(51), LABEL_B)).rejects.toThrow(/foreign key/)
    const partial = await db.as(GUEST_A, `select 1 from tasks where id = $1`, [uuid(51)])
    expect(partial.rows).toHaveLength(0)
  })

  it('deletes everything a task or a guest owned', async () => {
    await db.as(GUEST_A, `insert into task_assignees (task_id, member_id) values ($1, $2)`, [TASK_A, MEMBER_A])
    await db.as(GUEST_A, `delete from tasks where id = $1`, [TASK_A])
    const orphans = await db.admin.query(
      `select 1 from comments where task_id = $1 union all select 1 from activity where task_id = $1`, [TASK_A],
    )
    expect(orphans.rows).toHaveLength(0)

    await db.as(GUEST_B, `insert into task_assignees (task_id, member_id) values ($1, $2)`, [TASK_B, MEMBER_B])
    await db.as(GUEST_B, `insert into task_labels (task_id, label_id) values ($1, $2)`, [TASK_B, LABEL_B])
    await db.admin.query('delete from auth.users where id = $1', [GUEST_B])
    for (const table of TABLES) {
      const left = await db.admin.query(`select 1 from ${table} where user_id = $1`, [GUEST_B])
      expect(left.rows).toHaveLength(0)
    }
  })
})
