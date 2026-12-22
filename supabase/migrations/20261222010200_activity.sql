-- ---------------------------------------------------------------------------
-- Activity log
--
-- Triggers write the history, so every change is recorded no matter which
-- client made it, and no client can forge or skip an entry. The functions are
-- SECURITY DEFINER because guests have no insert right on public.activity.
-- They live in a schema the API does not expose, can only run as triggers, and
-- take user_id from the row RLS already approved.
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger tasks_touch before update on public.tasks
  for each row execute function private.touch_updated_at();

create function private.log_task() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activity (task_id, user_id, kind, new_value)
    values (new.id, new.user_id, 'created', new.status);
    return null;
  end if;

  -- One entry per field that really changed. Reordering inside a column only
  -- touches position, so it leaves no trace here.
  insert into public.activity (task_id, user_id, kind, old_value, new_value)
  select new.id, new.user_id, c.kind, c.old_value, c.new_value
  from (values
    ('status',      old.status,         new.status),
    ('title',       old.title,          new.title),
    ('description', null,               null),
    ('priority',    old.priority,       new.priority),
    ('due_date',    old.due_date::text, new.due_date::text)
  ) as c (kind, old_value, new_value)
  where case c.kind
    when 'description' then old.description is distinct from new.description
    else c.old_value is distinct from c.new_value
  end;
  return null;
end $$;

create trigger tasks_log after insert or update on public.tasks
  for each row execute function private.log_task();

-- Shared by task_assignees and task_labels. Names are copied into the entry so
-- the history still reads correctly after a member or label is deleted.
create function private.log_task_link() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  link      record;
  link_name text;
  link_kind text;
begin
  if tg_op = 'INSERT' then link := new; else link := old; end if;

  if tg_table_name = 'task_assignees' then
    link_kind := 'assignee';
    select m.name into link_name from public.members m where m.id = link.member_id;
  else
    link_kind := 'label';
    select l.name into link_name from public.labels l where l.id = link.label_id;
  end if;

  -- Reading from tasks skips two cases: the task itself is being deleted, and
  -- the link was made in the transaction that created the task ("created"
  -- already covers it).
  insert into public.activity (task_id, user_id, kind, old_value, new_value)
  select t.id, t.user_id,
         link_kind || case tg_op when 'INSERT' then '_added' else '_removed' end,
         case tg_op when 'DELETE' then link_name end,
         case tg_op when 'INSERT' then link_name end
  from public.tasks t
  where t.id = link.task_id and t.created_at <> now();
  return null;
end $$;

create trigger task_assignees_log after insert or delete on public.task_assignees
  for each row execute function private.log_task_link();
create trigger task_labels_log after insert or delete on public.task_labels
  for each row execute function private.log_task_link();

-- Unlink first, while the member or label still exists, so its name is logged.
create function private.unlink_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.task_assignees where member_id = old.id;
  return old;
end $$;

create trigger members_unlink before delete on public.members
  for each row execute function private.unlink_member();

create function private.unlink_label() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.task_labels where label_id = old.id;
  return old;
end $$;

create trigger labels_unlink before delete on public.labels
  for each row execute function private.unlink_label();

-- Triggers run without the caller needing EXECUTE, so nobody gets it.
revoke all on all functions in schema private from public, anon, authenticated;
