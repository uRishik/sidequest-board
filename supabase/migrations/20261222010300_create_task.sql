-- ---------------------------------------------------------------------------
-- create_task: a task plus its assignees and labels in one transaction, so a
-- dropped connection can never leave a half-created task.
-- SECURITY INVOKER: grants and RLS apply exactly as they do to direct calls.
-- ---------------------------------------------------------------------------

create function public.create_task(
  p_id           uuid,
  p_title        text,
  p_description  text   default '',
  p_status       text   default 'todo',
  p_priority     text   default 'normal',
  p_due_date     date   default null,
  p_position     text   default 'a0',
  p_assignee_ids uuid[] default '{}',
  p_label_ids    uuid[] default '{}'
) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.tasks (id, title, description, status, priority, due_date, position)
  values (p_id, p_title, p_description, p_status, p_priority, p_due_date, p_position);

  insert into public.task_assignees (task_id, member_id)
  select p_id, m from unnest(p_assignee_ids) as m;

  insert into public.task_labels (task_id, label_id)
  select p_id, l from unnest(p_label_ids) as l;
end $$;

revoke all on function public.create_task(uuid, text, text, text, text, date, text, uuid[], uuid[])
  from public, anon;
grant execute on function public.create_task(uuid, text, text, text, text, date, text, uuid[], uuid[])
  to authenticated;
