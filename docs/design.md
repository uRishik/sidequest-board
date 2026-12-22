# Design notes

## The look

The board is a table, columns are trays set into it, and tasks are tiles with
real thickness. One rule holds it together: **depth means you can pick it up or
press it**. Tiles, teammate tokens and the main button have an edge. Everything
else is flat.

- One typeface, Rubik, whose soft corners match the tiles. Weight and size do
  the work, not extra fonts.
- One set of eight player colours for labels, teammates, statuses and dates.
  Every pair of text and background passes WCAG AA in both themes.
- Yellow means "act": the main button and tasks due today.
- Priority is a die face and each status has its own shape, so nothing relies on
  colour alone.
- Motion answers the hand. A held tile swings with the direction of travel and
  settles when it lands. People who ask their system for less motion get none.

## The database is the backend

There is no server between the browser and Postgres, so the rules live in the
database, in three layers.

1. **Grants** decide which columns a guest can write at all. `user_id`,
   `created_at` and `updated_at` are never among them.
2. **Row level security** decides which rows. Every policy compares `user_id` to
   `auth.uid()`. A visitor with no session gets nothing.
3. **Composite foreign keys** on `(id, user_id)`. Foreign key checks skip row
   level security, so with a plain key a guest who guessed an id could attach a
   comment to someone else's task. With the owner in the key, Postgres refuses.

The activity log is written by triggers. No client can forge an entry or forget
one, and guests can only read it.

## Decisions worth explaining

**Assignees are a join table, not an `assignee_id` column.** A task can have more
than one assignee. The table also gives the activity log a row to react to, and
deleting a teammate clears their assignments without touching the tasks.

**Order is a fractional index.** Each task stores a short text key, and moving a
card writes a new key between its neighbours. One row changes however long the
column is, where integer positions would renumber everything below.

**Every write is optimistic and reversible.** The screen changes first, then
requests go out one at a time, so three quick moves cannot arrive in the wrong
order. Each write knows how to undo only itself. If one fails, the others stay.

**No request waits forever.** Each one has eight seconds. Reads and sign-in are
tried once more, then the app says what went wrong and offers a button. Writes
carry ids made in the browser, so sending one twice cannot create two tasks.

**Live updates carry no data.** After a change the database sends a "something
changed" ping on a channel only that guest can join, and other open tabs refetch
through the normal, protected path. There is no second way to read tasks that
would need its own security.

**A saved session is never replaced.** If a returning guest's session cannot be
refreshed, for example offline, the app shows an error with a retry. Quietly
signing in a new guest would swap their board for an empty one.

## Trade-offs

- A guest board belongs to one browser. Clearing site data loses it. Linking an
  email to the anonymous user would fix this without moving any data.
- Teammates are names on a board, not accounts. They cannot sign in, so all
  comments are from "You".
- When two tabs edit the same field, the last write wins.
- The whole board loads at once. That is right for hundreds of tasks. Thousands
  would need paging in the Done column and lists that only draw visible cards.
- Offline changes wait in memory, so they last as long as the tab.

## Next

1. Keep a board by linking an email address.
2. Shared boards: a `boards` table, a membership table, and policies that check
   membership in place of ownership.
3. Undo for deleted tasks, using a `deleted_at` column.
4. Cleaning up guests who have not returned for 90 days.
