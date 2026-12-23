# Sidequest

A task board with an audience. Tasks are tiles you pick up, swing across the
table and drop into a column, and a cast of cut-paper faces watches you do it.
Open it and you have your own private board, with nothing to sign up for.

![The home page: a cut-paper face with a die on its head, holding a hand of task tiles](docs/home.png)

![Dragging a task between columns](docs/drag.png)

## Try it on your computer

You need Node 22.18 or newer. No account, no Docker, no settings.

```bash
npm install
```

```bash
npm run demo
```

Open <http://localhost:5174>. Behind it is a real Postgres in memory with this
project's own schema and security rules, so it starts empty every time.

## What it does

- **A home page you can play with.** Roll the die to rearrange the face, follow
  one task across the board as you scroll, then let the page deal you a board to
  start from. The link always opens here, and the board has its own address,
  `/board`.
- **Someone under every column.** To Do is asleep until you pick a task up, the
  column you are over holds its breath, and Done sees stars when you finish one.
- **Four columns** (To Do, In Progress, In Review, Done) with drag and drop by
  mouse, touch or keyboard. Order inside a column is saved too.
- **Guest boards.** The first visit creates an anonymous Supabase user. Row
  level security keeps every guest to their own rows.
- **Fast entry.** Type a title, press Enter, type the next one.
- **Task details**: description, priority, due date, assignees, labels, links,
  comments and a history of every change.
- **Undo** for deleted tasks and comments, with everything that belonged to them.
- **Team and labels** you can add, rename, recolor and remove. Every team color
  comes with its own face.
- **Search and filters** by title, priority, assignee, label and due date. They
  live in the address bar, so a filtered view survives a reload.
- **A progress track** with one space per task, plus done, total and overdue
  counts. Finishing a task throws a little confetti.
- **Works when the network does not.** Changes show at once, undo themselves if
  the server refuses them, and wait their turn if you go offline. Closing the tab
  warns you if something is still unsaved.
- Light and dark themes, and a phone layout with one column per swipe. Turned on
  its side, a phone folds the filters away to leave room for the tasks.

![The same board in the dark theme](docs/board-dark.png)

| Key | Does |
| --- | --- |
| `N` | New task |
| `/` | Search |
| Arrow keys | Go from card to card |
| `Shift` + arrow keys | Move the card |
| `Enter` | Open the card |
| `?` | Show all shortcuts |

## Connect your own Supabase project

The free plan is enough.

1. In [Supabase](https://supabase.com), open **Authentication → Sign In /
   Providers** and turn on **Allow anonymous sign-ins**.

2. Open the **SQL Editor** and run the files in
   [`supabase/migrations`](supabase/migrations) one by one, in name order.

3. Copy `.env.example` to `.env.local` and fill in the project URL and the
   publishable key from **Project Settings → API Keys**.

4. Start the app at <http://localhost:5173>.

   ```bash
   npm run dev
   ```

Both values in `.env.local` are safe to ship to a browser. The secret and
`service_role` keys are not needed anywhere in this project.

To host your own copy on Vercel, set the same two values there and put your
project's address in the `Content-Security-Policy` line of
[`vercel.json`](vercel.json). It only lets the page talk to that one project.

## Tests

| Command | Checks |
| --- | --- |
| `npm run check` | Types, lint, formatting, unit tests, and database tests that attack the schema as a second guest |
| `npm run test:e2e` | The app in Chrome: dragging, keyboard, undo, two tabs, lost connections, home page, phone layout, accessibility |
| `npm run verify:rls` | Your live project, attacked with nothing but the public key |

The first two run on every push and need no Supabase project. The database is
[PGlite](https://pglite.dev), a real Postgres, with the same migrations. The live
check runs once a day.

## How it is put together

| Folder | Holds |
| --- | --- |
| `supabase/migrations` | Schema, security, activity log, live updates, undo and limits |
| `supabase/tests` | Database tests |
| `supabase/local` | The in-memory stand-in for Supabase behind the demo and the tests |
| `src/data` | Everything that talks to Supabase, and the optimistic updates |
| `src/features` | Home page, the cast, board, task panel, filters, team and progress track |
| `src/components` | Buttons, menus, tokens and other shared pieces |
| `src/lib` | Ordering, dates, errors and other plain functions |
| `e2e` | Browser tests |

React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, dnd-kit, Radix and
Supabase. There is no server of its own: the browser talks to Supabase, and the
database enforces the rules.

[docs/design.md](docs/design.md) explains the decisions and what I would change
next.
