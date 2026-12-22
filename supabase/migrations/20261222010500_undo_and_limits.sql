-- ---------------------------------------------------------------------------
-- Undo for deletes, moves in one step, and a ceiling on what a guest can store
-- ---------------------------------------------------------------------------

-- Deleting hides a row first, so it can be brought back with its comments,
-- assignees and history intact.
alter table public.tasks    add column deleted_at timestamptz;
alter table public.comments add column deleted_at timestamptz;
create index tasks_deleted_idx    on public.tasks    (user_id, deleted_at) where deleted_at is not null;
create index comments_deleted_idx on public.comments (user_id, deleted_at) where deleted_at is not null;

grant update (deleted_at) on public.tasks    to authenticated;
grant update (deleted_at) on public.comments to authenticated;
create policy "Guests update their own comments" on public.comments for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- The server's clock decides when, whatever time the browser sent.
create function private.stamp_deletion() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.deleted_at := now();
  return new;
end $$;

-- The 20 newest deletions stay recoverable. Older ones are erased for good.
create function private.erase_old_deletions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  execute format(
    'delete from public.%1$I where id in (
       select id from public.%1$I where user_id = $1 and deleted_at is not null
       order by deleted_at desc, id offset 20)', tg_table_name)
  using new.user_id;
  return null;
end $$;

create trigger tasks_deleting    before update of deleted_at on public.tasks    for each row when (new.deleted_at is not null) execute function private.stamp_deletion();
create trigger comments_deleting before update of deleted_at on public.comments for each row when (new.deleted_at is not null) execute function private.stamp_deletion();
create trigger tasks_deleted     after  update of deleted_at on public.tasks    for each row when (new.deleted_at is not null) execute function private.erase_old_deletions();
create trigger comments_deleted  after  update of deleted_at on public.comments for each row when (new.deleted_at is not null) execute function private.erase_old_deletions();

-- Comments could not change before, so their live ping has to learn about it.
create trigger comments_update_ping after update on public.comments for each row execute function private.ping_board();

-- Moves one card, or a whole column that needs new positions, in one step.
-- SECURITY INVOKER: grants and RLS apply exactly as they do to direct calls.
create function public.move_tasks(p_moves jsonb) returns void
language sql security invoker set search_path = '' as $$
  update public.tasks t
  set status = coalesce(m.status, t.status), position = m.position
  from jsonb_to_recordset(p_moves) as m (id uuid, status text, position text)
  where t.id = m.id;
$$;
revoke all on function public.move_tasks(jsonb) from public, anon;
grant execute on function public.move_tasks(jsonb) to authenticated;

-- Guests are free to create and the key is public, so without a ceiling one
-- script could fill the database for everyone.
create index comments_user_idx on public.comments (user_id);

create function private.enforce_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  used bigint;
begin
  case tg_table_name
    when 'tasks'    then select count(*) into used from public.tasks    where user_id = new.user_id and deleted_at is null;
    when 'comments' then select count(*) into used from public.comments where user_id = new.user_id and deleted_at is null;
    when 'members'  then select count(*) into used from public.members  where user_id = new.user_id;
    when 'labels'   then select count(*) into used from public.labels   where user_id = new.user_id;
  end case;
  if used >= tg_argv[0]::bigint then
    raise exception 'A board holds up to % %', tg_argv[0], tg_table_name using errcode = 'program_limit_exceeded';
  end if;
  return new;
end $$;

create trigger tasks_limit    before insert on public.tasks    for each row execute function private.enforce_limit(1000);
create trigger comments_limit before insert on public.comments for each row execute function private.enforce_limit(5000);
create trigger members_limit  before insert on public.members  for each row execute function private.enforce_limit(100);
create trigger labels_limit   before insert on public.labels   for each row execute function private.enforce_limit(100);

-- Each task keeps its newest 100 history entries.
create function private.trim_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.activity
  where task_id = new.task_id and id <= (
    select id from public.activity where task_id = new.task_id order by id desc offset 100 limit 1);
  return null;
end $$;
create trigger activity_trim after insert on public.activity for each row execute function private.trim_activity();

-- Rows saved together still need an order, so give each its own moment.
alter table public.members  alter column created_at set default clock_timestamp();
alter table public.labels   alter column created_at set default clock_timestamp();
alter table public.comments alter column created_at set default clock_timestamp();

revoke all on all functions in schema private from public, anon, authenticated;
