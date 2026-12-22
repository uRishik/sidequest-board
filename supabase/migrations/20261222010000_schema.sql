-- ---------------------------------------------------------------------------
-- Schema
--
-- Every row belongs to exactly one guest (user_id). Child tables point at
-- their parents through a composite key (id, user_id), so the database itself
-- refuses to link one guest's task to another guest's label, member or
-- comment. Foreign key checks bypass RLS; the composite key closes that gap.
-- ---------------------------------------------------------------------------

create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 10000),
  status      text not null default 'todo'
              check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority    text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date    date,
  -- Fractional index: a move rewrites one row, never the whole column.
  -- Collation "C" makes Postgres sort it by byte, exactly as the client does.
  position    text collate "C" not null default 'a0' check (char_length(position) between 1 and 200),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);

create table public.members (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  color      text not null check (color in ('red', 'orange', 'yellow', 'green', 'teal', 'blue', 'plum', 'pink')),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.labels (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  color      text not null check (color in ('red', 'orange', 'yellow', 'green', 'teal', 'blue', 'plum', 'pink')),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.task_assignees (
  task_id    uuid not null,
  member_id  uuid not null,
  user_id    uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (task_id, member_id),
  foreign key (task_id, user_id)   references public.tasks (id, user_id)   on delete cascade,
  foreign key (member_id, user_id) references public.members (id, user_id) on delete cascade
);

create table public.task_labels (
  task_id    uuid not null,
  label_id   uuid not null,
  user_id    uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (task_id, label_id),
  foreign key (task_id, user_id)  references public.tasks (id, user_id)  on delete cascade,
  foreign key (label_id, user_id) references public.labels (id, user_id) on delete cascade
);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null,
  user_id    uuid not null default auth.uid(),
  body       text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

-- Append-only history, written by triggers. Clients can read it, never write it.
create table public.activity (
  id         bigint generated always as identity primary key,
  task_id    uuid not null,
  user_id    uuid not null,
  kind       text not null check (kind in (
               'created', 'status', 'title', 'description', 'priority', 'due_date',
               'assignee_added', 'assignee_removed', 'label_added', 'label_removed')),
  old_value  text,
  new_value  text,
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

-- Indexes: the board query, and one per foreign key a cascade has to walk.
create index tasks_board_idx             on public.tasks (user_id, status, position);
create index members_user_idx            on public.members (user_id, created_at);
create unique index labels_user_name_idx on public.labels (user_id, lower(btrim(name)));
create index task_assignees_member_idx   on public.task_assignees (member_id, user_id);
create index task_labels_label_idx       on public.task_labels (label_id, user_id);
create index comments_task_idx           on public.comments (task_id, created_at);
create index activity_task_idx           on public.activity (task_id, id);
