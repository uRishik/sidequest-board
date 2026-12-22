# Design notes

## The look

The board is a table, columns are trays set into it, and tasks are tiles with
real thickness. One rule holds it together: **depth means you can pick it up or
press it**. Tiles, teammate tokens and the main button have an edge. Everything
else is flat.

- **The home page is a game box.** The first screen is the lid, with a track, a
  die that rolls and a hand of five real tiles. Scrolling unpacks the rest: one
  task followed across the board, the parts laid out on the table, two tabs that
  stay in step. Press the button and the lid lifts off while the tiles are dealt
  onto the board. Those are the tasks a new guest starts with.
- **Built from the real thing.** The tiles, due dates and score track on the home
  page are the same components the board uses, so the two cannot drift apart.
- **Every table has its own color.** Yellow lid, sky, cobalt, pink, night. Text
  and buttons take their colors from the table they lie on.
- **Columns are painted by status**, in the same colors as the score track, so a
  task's place reads from across the room.
- **One color, one meaning on the board.** Yellow means act: the main button and
  tasks due today. The interface keeps red for late tasks, so the sample's bug
  label is orange.
- **Quiet by default.** Normal priority shows no icon on a card, because an icon
  on every card says nothing. High priority is a solid die face, so it reads
  without color too. Each status has its own shape for the same reason.
- **Trays are as tall as their content.** Four full-height slabs made an
  empty board look heavier than a full one.
- **One typeface**, Rubik, whose soft corners match the tiles. Weight and size do
  the work, not extra fonts.
- **Motion answers the hand.** A held tile swings with the direction of travel,
  the tray below it lights up, and the tile settles when it lands, with confetti
  if that was Done. On the home page things move when it opens, when it scrolls or
  when you touch them, and never in a loop. People who ask their system for less
  motion get none.

Every pair of text and background passes WCAG AA in both themes, and the browser
tests check that on every push.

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
card writes a new key between its neighbors. One row changes however long the
column is, where integer positions would renumber everything below. When keys do
have to be rewritten, one database call changes them all or none.

**Every write is optimistic and reversible.** The screen changes first, then
requests go out one at a time, so three quick moves cannot arrive in the wrong
order. Each write knows how to undo only itself. If one fails, the others stay.

**One change, one save, one read.** Every table a change touches announces itself,
and the tab that made the change hears it too. Those signals are collected for a
quarter of a second and answered with a single refetch.

**Delete hides, then forgets.** Deleting sets `deleted_at`, so undo brings back a
task with its comments, people and history. The database keeps the 20 newest
deletions and erases older ones, so hidden rows cannot pile up.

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

**The tests run against a real database.** `supabase/local` answers the requests
this app makes with a real Postgres and the project's own migrations. The browser
tests therefore cover the security rules too, and nobody needs an account to run
them.

## Trade-offs

- A guest board belongs to one browser. Clearing site data loses it. Linking an
  email to the anonymous user would fix this without moving any data.
- Teammates are names on a board, not accounts. They cannot sign in, so all
  comments are from "You".
- When two tabs edit the same field, the last write wins.
- The whole board loads at once. That is right for hundreds of tasks. Thousands
  would need paging in the Done column and lists that only draw visible cards.
- Offline changes wait in memory. The app warns before the tab closes, but a
  crash loses them.
- Each guest has a ceiling (1,000 tasks, 5,000 comments), and Supabase limits new
  guests to 30 an hour per network. That slows down someone who wants to fill the
  free database. Stopping them would take a CAPTCHA at sign-in.

## Next

1. Keep a board by linking an email address.
2. Shared boards: a `boards` table, a membership table, and policies that check
   membership in place of ownership.
3. A CAPTCHA before a guest is created.
4. Cleaning up guests who have not returned for 90 days.
