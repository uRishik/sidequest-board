import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

/**
 * Runs the real migrations on an in-process Postgres, for the tests and the
 * demo. Only the parts Supabase provides (roles, auth.uid(), realtime.send) are
 * stubbed, with the same signatures and behaviour.
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;

  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

  create schema realtime;
  grant usage on schema realtime to authenticated;
  create table realtime.messages (id bigserial, topic text, event text, payload jsonb, private boolean);
  alter table realtime.messages enable row level security;
  grant select on realtime.messages to authenticated;
  create function realtime.topic() returns text language sql stable as
    $$ select nullif(current_setting('realtime.topic', true), '') $$;
  create function realtime.send(payload jsonb, event text, topic text, private boolean default true)
    returns void language sql as
    $$ insert into realtime.messages (payload, event, topic, private) values ($1, $2, $3, $4) $$;

  -- Supabase's default privileges are the unsafe starting point the security
  -- migration has to lock down, so reproduce them.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`

export const GUEST_A = '00000000-0000-4000-8000-00000000000a'
export const GUEST_B = '00000000-0000-4000-8000-00000000000b'

/** Migrate once per test file; each test then gets its own copy. */
let template: Promise<PGlite> | undefined

async function migrate() {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  const dir = join(import.meta.dirname, '../migrations')
  for (const file of readdirSync(dir).sort()) {
    await db.exec(readFileSync(join(dir, file), 'utf8'))
  }
  await db.query('insert into auth.users (id) values ($1), ($2)', [GUEST_A, GUEST_B])
  return db
}

export async function createDatabase() {
  template ??= migrate()
  const db = (await (await template).clone()) as PGlite

  /** Run one statement the way the API would: as a role, with a JWT subject. */
  async function run<T = Record<string, unknown>>(
    role: 'anon' | 'authenticated',
    sub: string,
    sql: string,
    params: unknown[] = [],
  ) {
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [sub])
      await tx.exec(`set local role ${role}`)
      return tx.query<T>(sql, params)
    })
  }

  return {
    admin: db,
    as: <T = Record<string, unknown>>(guest: string, sql: string, params?: unknown[]) =>
      run<T>('authenticated', guest, sql, params),
    withoutSession: (sql: string, params?: unknown[]) => run('anon', '', sql, params),
  }
}
