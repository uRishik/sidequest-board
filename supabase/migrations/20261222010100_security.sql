-- ---------------------------------------------------------------------------
-- Security: grants decide which operations and columns exist for a guest,
-- RLS decides which rows. Both start from "nothing".
--
-- Anonymous sign-in gives each guest a real auth.users row and the
-- `authenticated` role, so auth.uid() identifies them. The `anon` role (no
-- session at all) gets no access to anything.
-- ---------------------------------------------------------------------------

revoke all on public.tasks, public.members, public.labels, public.task_assignees,
              public.task_labels, public.comments, public.activity
  from public, anon, authenticated;

-- user_id, created_at and updated_at are deliberately missing from every list:
-- the database sets them and a client cannot override them.
grant select, delete on public.tasks to authenticated;
grant insert (id, title, description, status, priority, due_date, position) on public.tasks to authenticated;
grant update (title, description, status, priority, due_date, position)     on public.tasks to authenticated;

grant select, delete on public.members to authenticated;
grant insert (id, name, color) on public.members to authenticated;
grant update (name, color)     on public.members to authenticated;

grant select, delete on public.labels to authenticated;
grant insert (id, name, color) on public.labels to authenticated;
grant update (name, color)     on public.labels to authenticated;

grant select, delete on public.task_assignees to authenticated;
grant insert (task_id, member_id) on public.task_assignees to authenticated;

grant select, delete on public.task_labels to authenticated;
grant insert (task_id, label_id) on public.task_labels to authenticated;

grant select, delete on public.comments to authenticated;
grant insert (id, task_id, body) on public.comments to authenticated;

grant select on public.activity to authenticated;

alter table public.tasks          enable row level security;
alter table public.members        enable row level security;
alter table public.labels         enable row level security;
alter table public.task_assignees enable row level security;
alter table public.task_labels    enable row level security;
alter table public.comments       enable row level security;
alter table public.activity       enable row level security;

-- (select auth.uid()) is evaluated once per statement instead of once per row.
create policy "Guests read their own tasks"   on public.tasks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Guests create their own tasks" on public.tasks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Guests update their own tasks" on public.tasks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Guests delete their own tasks" on public.tasks for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Guests read their own members"   on public.members for select to authenticated using ((select auth.uid()) = user_id);
create policy "Guests create their own members" on public.members for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Guests update their own members" on public.members for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Guests delete their own members" on public.members for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Guests read their own labels"   on public.labels for select to authenticated using ((select auth.uid()) = user_id);
create policy "Guests create their own labels" on public.labels for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Guests update their own labels" on public.labels for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Guests delete their own labels" on public.labels for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Guests read their own assignees"   on public.task_assignees for select to authenticated using ((select auth.uid()) = user_id);
create policy "Guests create their own assignees" on public.task_assignees for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Guests delete their own assignees" on public.task_assignees for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Guests read their own task labels"   on public.task_labels for select to authenticated using ((select auth.uid()) = user_id);
create policy "Guests create their own task labels" on public.task_labels for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Guests delete their own task labels" on public.task_labels for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Guests read their own comments"   on public.comments for select to authenticated using ((select auth.uid()) = user_id);
create policy "Guests create their own comments" on public.comments for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Guests delete their own comments" on public.comments for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Guests read their own activity" on public.activity for select to authenticated using ((select auth.uid()) = user_id);
