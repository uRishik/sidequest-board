// Runs the whole app on this computer, with no Supabase account:
//
//   npm run demo
//
// The database is a real Postgres in memory, so it starts empty every time.

import { createServer } from 'vite'
import { startServer } from '../supabase/local/server.ts'

const supabase = await startServer(Number(process.env.SUPABASE_PORT ?? 0))
// Values set here win over anything in .env.local.
process.env.VITE_SUPABASE_URL = supabase.url
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'demo'

const port = Number(process.env.PORT ?? 5174)
const app = await createServer({ server: { port, strictPort: true } })
await app.listen()
app.printUrls()
