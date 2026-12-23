import { randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import type { AddressInfo } from 'node:net'
import { WebSocketServer, type WebSocket } from 'ws'
import { createDatabase } from './database.ts'

/**
 * A small stand-in for Supabase, so the app and its browser tests run without
 * an account. It speaks only the requests this app makes, but behind them is a
 * real Postgres with the project's own migrations, grants and RLS policies.
 * Everything lives in memory and is gone when it stops.
 */

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE',
  // A wildcard does not cover `authorization`, so the headers are named.
  'access-control-allow-headers':
    'authorization, apikey, content-type, content-profile, accept-profile, prefer, x-client-info, x-supabase-api-version',
}
const STATUS_OF: Record<string, number> = { '23505': 409, '23503': 409, '42501': 403 }
const NAME = /^[a-z_]+$/

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/** Unsigned: this server believes whoever it is told it is talking to. */
function session(id: string) {
  const expires_at = Math.floor(Date.now() / 1000) + 3600
  const user = {
    id,
    aud: 'authenticated',
    role: 'authenticated',
    is_anonymous: true,
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  }
  const access_token = [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({ sub: id, role: 'authenticated', exp: expires_at }),
    encode({}),
  ].join('.')
  return { access_token, token_type: 'bearer', expires_in: 3600, expires_at, refresh_token: id, user }
}

function guestIn(token = ''): string | null {
  const claims = token.split('.')[1]
  return claims ? (JSON.parse(Buffer.from(claims, 'base64url').toString()).sub ?? null) : null
}

/** The one read that joins tables, as PostgREST would answer it. */
const TASKS = `
  select id, title, description, status, priority, due_date::text, position, created_at, updated_at,
    (select coalesce(json_agg(json_build_object('member_id', member_id)), '[]') from task_assignees where task_id = tasks.id) as task_assignees,
    (select coalesce(json_agg(json_build_object('label_id', label_id)), '[]') from task_labels where task_id = tasks.id) as task_labels,
    (select json_build_array(json_build_object('count', count(*))) from comments where task_id = tasks.id and comments.deleted_at is null) as comments
  from tasks`

export async function startServer(port: number) {
  const db = await createDatabase()

  async function readBody(request: IncomingMessage) {
    let text = ''
    for await (const chunk of request) text += chunk
    return text ? JSON.parse(text) : {}
  }

  /** Turns `?task_id=eq.123&deleted_at=is.null` into a where clause. */
  function whereOf(params: URLSearchParams, taken: number) {
    const values: string[] = []
    const tests: string[] = []
    for (const [column, test] of params) {
      if (!NAME.test(column)) continue
      if (test === 'is.null') tests.push(`${column} is null`)
      if (test.startsWith('eq.')) tests.push(`${column} = $${taken + values.push(test.slice(3))}`)
    }
    return { sql: tests.length ? ` where ${tests.join(' and ')}` : '', values }
  }

  async function answer(request: IncomingMessage): Promise<[status: number, body?: unknown]> {
    const url = new URL(request.url!, 'http://localhost')
    const body = await readBody(request)

    if (url.pathname === '/auth/v1/signup') {
      const id = randomUUID()
      await db.admin.query('insert into auth.users (id) values ($1)', [id])
      return [200, session(id)]
    }
    if (url.pathname === '/auth/v1/token') return [200, session(body.refresh_token)]

    const guest = guestIn(request.headers.authorization)
    const run = (sql: string, values: unknown[] = []) =>
      guest ? db.as(guest, sql, values) : db.withoutSession(sql, values)
    const [, , , table = '', rpc = ''] = url.pathname.split('/') // /rest/v1/table or /rest/v1/rpc/name
    if (!NAME.test(rpc || table)) return [404, { message: 'Not found' }]

    if (table === 'rpc') {
      const names = Object.keys(body).filter((name) => NAME.test(name))
      await run(
        `select ${rpc}(${names.map((name, i) => `${name} => $${i + 1}`).join()})`,
        names.map((name) => body[name]),
      )
      return [204]
    }

    if (request.method === 'GET') {
      const where = whereOf(url.searchParams, 0)
      if (table === 'tasks') return [200, (await run(TASKS + where.sql, where.values)).rows]
      const order = (url.searchParams.get('order') ?? 'id')
        .split(',')
        .map((part) => part.split('.'))
        .filter(([column]) => NAME.test(column ?? ''))
        .map(([column, direction]) => `${column} ${direction === 'desc' ? 'desc' : 'asc'}`)
      const { rows } = await run(`select * from ${table}${where.sql} order by ${order.join()}`, where.values)
      return [200, rows]
    }

    const rows = [body].flat()
    const columns = Object.keys(rows[0] ?? {}).filter((name) => NAME.test(name))
    if (request.method === 'POST') {
      await run(
        `insert into ${table} (${columns.join()}) select ${columns.join()} from jsonb_populate_recordset(null::${table}, $1)`,
        [rows],
      )
      return [201]
    }
    const where = whereOf(url.searchParams, request.method === 'PATCH' ? 1 : 0)
    if (request.method === 'PATCH') {
      await run(
        `update ${table} set ${columns.map((c) => `${c} = new.${c}`).join()} from (select ${columns.map((c) => `${c}`).join()} from jsonb_populate_record(null::${table}, $1)) new${where.sql}`,
        [body, ...where.values],
      )
    } else {
      await run(`delete from ${table}${where.sql}`, where.values)
    }
    return [204]
  }

  const http = createServer((request, response) => {
    const send = (status: number, body?: unknown) => {
      response.writeHead(status, { ...CORS, 'content-type': 'application/json' })
      response.end(body === undefined ? undefined : JSON.stringify(body))
    }
    if (request.method === 'OPTIONS') return send(204)
    answer(request).then(
      ([status, body]) => send(status, body),
      ({ code = 'XX000', message }) => send(STATUS_OF[code] ?? 400, { code, message, details: null, hint: null }),
    )
  })

  await announceChanges(db.admin, new WebSocketServer({ server: http }))
  await new Promise<void>((resolve) => http.listen(port, resolve))
  const { port: chosen } = http.address() as AddressInfo
  return { url: `http://localhost:${chosen}`, close: () => http.close() }
}

/** Live updates: just enough of the Phoenix protocol that supabase-js speaks. */
async function announceChanges(db: Awaited<ReturnType<typeof createDatabase>>['admin'], sockets: WebSocketServer) {
  const listeners = new Map<string, Set<WebSocket>>()

  sockets.on('connection', (socket) => {
    socket.on('message', async (data) => {
      const [joinRef, ref, topic, event, payload] = JSON.parse(String(data))
      const reply = (status: 'ok' | 'error', response = {}) =>
        socket.send(JSON.stringify([joinRef, ref, topic, 'phx_reply', { status, response }]))
      if (event === 'phx_leave') listeners.get(topic)?.delete(socket)
      if (event === 'phx_join') {
        // Supabase decides by the policy on realtime.messages; here there is one rule.
        if (topic !== `realtime:board:${guestIn(payload.access_token)}`)
          return reply('error', { reason: 'Unauthorized' })
        listeners.set(topic, (listeners.get(topic) ?? new Set()).add(socket))
      }
      reply('ok')
    })
    socket.on('close', () => listeners.forEach((open) => open.delete(socket)))
  })

  await db.exec(`
    create function realtime.announce() returns trigger language plpgsql as $$
    begin
      perform pg_notify('realtime', json_build_object('topic', new.topic, 'event', new.event, 'payload', new.payload)::text);
      return null;
    end $$;
    create trigger announce after insert on realtime.messages for each row execute function realtime.announce();`)
  await db.listen('realtime', (message) => {
    const { topic, event, payload } = JSON.parse(message)
    const frame = JSON.stringify([null, null, `realtime:${topic}`, 'broadcast', { type: 'broadcast', event, payload }])
    for (const socket of listeners.get(`realtime:${topic}`) ?? []) socket.send(frame)
  })
}
