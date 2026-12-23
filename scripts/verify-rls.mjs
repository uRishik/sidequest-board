// Attacks the live project the way a curious guest could: with nothing but the
// public key that ships in the browser bundle.
//
//   npm run verify:rls
//
// Signs in two anonymous guests, lets one try to reach the other's board, and
// exits with an error if anything gets through. Its test rows are deleted at
// the end. Supabase allows 30 new guests an hour per network; this uses two.

import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) {
  console.error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local first.')
  process.exit(1)
}

const NOT_ALLOWED = '42501'
const NO_SUCH_PARENT = '23503'
const TABLES = ['tasks', 'members', 'labels', 'comments', 'activity', 'task_assignees', 'task_labels']

let failures = 0
function check(name, passed, detail) {
  if (!passed) failures += 1
  console.log(`${passed ? 'pass' : 'FAIL'}  ${name}${passed || !detail ? '' : `\n      ${JSON.stringify(detail)}`}`)
}

const connect = () => createClient(url, key, { auth: { persistSession: false } })

async function newGuest() {
  const client = connect()
  const { data, error } = await client.auth.signInAnonymously()
  if (error) throw new Error(`Anonymous sign-in failed: ${error.message}`)
  return { client, id: data.user.id }
}

/**
 * Tries to join a private channel. Only an explicit "unauthorized" counts as a
 * refusal: a dropped connection is not proof of security. The client retries by
 * itself, which a project that has been idle needs while it wakes up.
 */
const join = (client, topic, onPing = () => {}) =>
  new Promise((resolve) => {
    const result = { joined: false, refused: false, reason: 'no answer' }
    const timer = setTimeout(() => resolve(result), 20_000)
    client
      .channel(topic, { config: { private: true } })
      .on('broadcast', { event: 'changed' }, onPing)
      .subscribe((status, error) => {
        result.joined = status === 'SUBSCRIBED'
        result.reason = error?.message ?? status
        result.refused = /unauthorized/i.test(result.reason)
        if (!result.joined && !result.refused) return
        clearTimeout(timer)
        resolve(result)
      })
  })

const alice = await newGuest()
const mallory = await newGuest()
const stranger = connect()

const task = randomUUID()
const note = randomUUID()
const member = randomUUID()
const label = randomUUID()

try {
  let pings = 0
  const listening = await join(alice.client, `board:${alice.id}`, () => (pings += 1))
  check('A guest can listen to their own board', listening.joined, listening)

  const setup = [
    await alice.client.from('members').insert({ id: member, name: 'Alice’s teammate', color: 'blue' }),
    await alice.client.from('labels').insert({ id: label, name: 'Private', color: 'red' }),
    await alice.client.rpc('create_task', {
      p_id: task,
      p_title: 'Alice’s secret',
      p_description: '',
      p_status: 'todo',
      p_priority: 'normal',
      p_due_date: null,
      p_position: 'a0',
      p_assignee_ids: [member],
      p_label_ids: [label],
    }),
    await alice.client.from('comments').insert({ id: note, task_id: task, body: 'For my eyes only' }),
    await alice.client.from('tasks').update({ status: 'in_progress' }).eq('id', task),
  ]
  const setupError = setup.find((r) => r.error)?.error
  check('A guest can use their own board', !setupError, setupError)

  const log = await alice.client
    .from('activity')
    .select('kind, old_value, new_value')
    .eq('task_id', task)
    .eq('kind', 'status')
  check(
    'Moving a task is logged by the database',
    log.data?.length === 1 && log.data[0].new_value === 'in_progress',
    log,
  )

  for (const table of TABLES) {
    const seen = await mallory.client.from(table).select('*')
    check(`Another guest sees no rows in ${table}`, seen.data?.length === 0, seen)
    const anonymous = await stranger.from(table).select('*')
    check(`Without a session, ${table} is refused`, anonymous.error?.code === NOT_ALLOWED, anonymous)
  }

  const edit = await mallory.client.from('tasks').update({ title: 'Hacked' }).eq('id', task).select('id')
  check('Another guest cannot edit the task', !edit.data?.length, edit)
  const wipe = await mallory.client.from('tasks').delete().eq('id', task).select('id')
  check('Another guest cannot delete the task', !wipe.data?.length, wipe)

  const hide = await mallory.client.from('tasks').update({ deleted_at: 'now' }).eq('id', task).select('id')
  check('Another guest cannot mark the task as deleted', !hide.data?.length, hide)
  const hush = await mallory.client.from('comments').update({ deleted_at: 'now' }).eq('id', note).select('id')
  check('Another guest cannot delete the comment', !hush.data?.length, hush)

  const moves = [{ id: task, status: 'done', position: 'a5' }]
  await mallory.client.rpc('move_tasks', { p_moves: moves })
  const place = await alice.client.from('tasks').select('status, position').eq('id', task)
  check(
    'Another guest cannot move the task',
    place.data?.[0]?.status === 'in_progress' && place.data[0].position === 'a0',
    place,
  )
  const shove = await stranger.rpc('move_tasks', { p_moves: moves })
  check('Without a session, moving is refused', shove.error?.code === NOT_ALLOWED, shove)

  const comment = await mallory.client.from('comments').insert({ id: randomUUID(), task_id: task, body: 'Hello' })
  check('Another guest cannot comment on the task', comment.error?.code === NO_SUCH_PARENT, comment)
  const link = await mallory.client.from('task_labels').insert({ task_id: task, label_id: label })
  check('Another guest cannot link to the task', Boolean(link.error), link)

  const forged = await mallory.client
    .from('tasks')
    .insert({ id: randomUUID(), title: 'Planted', position: 'a0', user_id: alice.id })
  check('A task cannot be created in someone else’s name', forged.error?.code === NOT_ALLOWED, forged)
  const given = await alice.client.from('tasks').update({ user_id: mallory.id }).eq('id', task)
  check('A task cannot be handed to another owner', given.error?.code === NOT_ALLOWED, given)
  const history = await alice.client.from('activity').insert({ task_id: task, kind: 'title' })
  check('The activity log cannot be written by hand', history.error?.code === NOT_ALLOWED, history)

  const spying = await join(mallory.client, `board:${alice.id}`)
  check('Another guest cannot listen to the board', spying.refused, spying)

  const intact = await alice.client.from('tasks').select('title, status').eq('id', task)
  check(
    'The task is unchanged after all of this',
    intact.data?.[0]?.title === 'Alice’s secret' && intact.data[0].status === 'in_progress',
    intact,
  )

  await alice.client.from('tasks').update({ deleted_at: 'now' }).eq('id', task)
  await alice.client.from('tasks').update({ deleted_at: null }).eq('id', task)
  const back = await alice.client.from('comments').select('body').eq('task_id', task)
  check('A deleted task comes back with its comments', back.data?.length === 1, back)
  check('Changes were announced to the owner’s open tabs', pings > 0, { pings })
} finally {
  await alice.client.from('tasks').delete().eq('id', task)
  await alice.client.from('members').delete().eq('id', member)
  await alice.client.from('labels').delete().eq('id', label)
  await Promise.all([alice, mallory].map(({ client }) => client.removeAllChannels()))
}

console.log(failures ? `\n${failures} checks failed.` : '\nAll checks passed.')
process.exit(failures ? 1 : 0)
