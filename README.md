# Sidequest

A task board that handles like a board game. Tasks are tiles you pick up, swing
across the table and drop into a column. Open it and you have your own private
board, with nothing to sign up for.

![Dragging a task between columns](docs/drag.png)

## What it does

- **Four columns** (To Do, In Progress, In Review, Done) with drag and drop by
  mouse, touch or keyboard. Order inside a column is saved too.
- **Guest boards.** The first visit creates an anonymous Supabase user. Row
  level security keeps every guest to their own rows.
- **Task details**: description, priority, due date, assignees, labels, comments
  and a history of every change.
- **Team and labels** you can add, rename, recolour and remove.
- **Search and filters** by title, priority, assignee, label and due date. They
  live in the address bar, so a filtered view survives a reload.
- **A progress track** with one space per task, plus total, done and overdue
  counts.
- **Works when the network does not.** Changes show at once, undo themselves if
  the server refuses them, and wait their turn if you go offline.
- Light and dark themes, and a phone layout with one column per swipe.

![The same board in the dark theme](docs/board-dark.png)

| Key | Does |
| --- | --- |
| `N` | New task |
| `/` | Search |
| Arrow keys | Go from card to card |
| `Shift` + arrow keys | Move the card |
| `Enter` | Open the card |

## Run it locally

You need Node 22 or newer and a free [Supabase](https://supabase.com) project.

1. Install the packages.

   ```bash
   npm install
   ```

2. In Supabase, open **Authentication → Sign In / Providers** and turn on
   **Allow anonymous sign-ins**.

3. Open the **SQL Editor** and run the files in
   [`supabase/migrations`](supabase/migrations) one by one, in name order.

4. Copy `.env.example` to `.env.local` and fill in the project URL and the
   publishable key from **Project Settings → API Keys**.

5. Start the app at <http://localhost:5173>.

   ```bash
   npm run dev
   ```

Both values in `.env.local` are safe to ship to a browser. The secret and
`service_role` keys are not needed anywhere in this project.

To host your own copy on Vercel, set the same two values there and put your
project's address in the `Content-Security-Policy` line of
[`vercel.json`](vercel.json). It only lets the page talk to that one project.

## Checks

```bash
npm run check
```

Runs the type checker, the linter and all tests. The database tests start a real
Postgres in memory ([PGlite](https://pglite.dev)), apply the same migrations and
attack them as a second guest, so they need no Docker and no Supabase project.

```bash
npm run verify:rls
```

Does the same against your live project. It signs in two guests with the public
key and fails if either can reach the other's data.

GitHub runs the first set on every push and the live check once a day.

## How it is put together

| Folder | Holds |
| --- | --- |
| `supabase/migrations` | Schema, security, activity log, task creation, live updates |
| `supabase/tests` | Database tests |
| `src/data` | Everything that talks to Supabase, and the optimistic updates |
| `src/features` | Board, task panel, filters, team and progress track |
| `src/components` | Buttons, menus, tokens and other shared pieces |
| `src/lib` | Ordering, dates, errors and other plain functions |

React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, dnd-kit, Radix and
Supabase. There is no server of its own: the browser talks to Supabase, and the
database enforces the rules.

[docs/design.md](docs/design.md) explains the decisions and what I would change
next.
