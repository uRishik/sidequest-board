# Design notes

## The look

A die shows several of its faces at once. So does a cubist portrait. That is the
whole idea: the board stays a game, with tasks as tiles you can pick up, and the
people around the table are cut-paper faces seen from the front and the side at
the same time.

- **One drawing, six moods, six haircuts.** Every face is the same set of cut
  pieces. A mood is a list of positions, one for each side of a die, and changing
  it slides the pieces into a new portrait. A haircut and a set of papers make it
  somebody else. The faces are drawn in code, with no image files and no animation
  library.
- **The faces do a job.** To Do wakes up when a task is picked up, the column
  under a held task looks surprised, and Done sees stars after a drop. It is the
  same information the highlighted tray gives, told a second way, so nothing is
  lost for someone who cannot see it. They are all the same size, look over the
  edge of the table when a column leaves them little room, and never take a click.
- **A color is a person.** Each of the eight team colors has a face of its own, so
  picking a color for a teammate also picks who they are.
- **Six flat papers, and the art never dims.** Yellow, cobalt, pink, green, tomato
  and sky are the same in both themes. Only the table behind them changes: white
  and lavender by day, ink by night.
- **Color belongs to the head of a column.** Each status has one, used on the board,
  in the progress track, on top of an open task and all through the home page. Trays
  and tiles stay quiet, so the work is easier to read than the decoration.
- **Depth means you can pick it up or press it.** Tiles, teammate tokens and the
  main button have an edge. Everything else is flat paper.
- **One color, one meaning on the tiles.** Yellow means act: the main button and
  tasks due today. The interface keeps red for late tasks, so the sample's bug
  label is orange.
- **Quiet by default.** Normal priority shows no icon on a card, because an icon
  on every card says nothing. High priority is a solid die face, so it reads
  without color too. Each status has its own shape for the same reason.
- **Two typefaces.** Dela Gothic One for posters, column names and the logo, Rubik for
  everything you read or type.
- **The home page is edited like a film.** Every scene has its own paper and no two
  neighbors share one, so each cut is visible. Four strips of paper cover the page
  when you press the button, and each folds up into the head of its own column. The
  tiles that are dealt are the ones the face was holding, and they are the tasks a new
  guest starts with.
- **Motion answers the hand.** Eyes follow the pointer, a held tile swings with the
  direction of travel, and things move when you scroll or touch them, never in a loop.
  People who ask their system for less motion get none.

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

**The home page and the board have separate addresses.** The first version showed
the home page only to people without a board, so anyone who came back never saw it
again. Now `/` is always the home page and `/board` is always the board, and links
to a task from before that still open. Any other address gets a page that says so,
with a real 404 status, and does not create a guest.

**The board and the database client are downloads of their own.** The home page
appears without waiting for them, and they arrive while someone is still reading. The
main button unlocks when they are there, so pressing it never leads to a blank page.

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
