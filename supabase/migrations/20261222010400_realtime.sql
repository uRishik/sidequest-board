-- ---------------------------------------------------------------------------
-- Live updates between a guest's open tabs
--
-- Each change sends a content-free "something changed" ping to a private
-- channel named after the guest. The browser then refetches through RLS, so no
-- task data ever travels over the socket.
-- ---------------------------------------------------------------------------

create policy "Guests listen to their own board"
  on realtime.messages for select to authenticated
  using ((select realtime.topic()) = 'board:' || (select auth.uid())::text);

create function private.ping_board() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  if tg_op = 'DELETE' then owner := old.user_id; else owner := new.user_id; end if;
  perform realtime.send(
    jsonb_build_object('table', tg_table_name), 'changed', 'board:' || owner::text, true
  );
  return null;
end $$;

revoke all on function private.ping_board() from public, anon, authenticated;

create trigger tasks_ping          after insert or update or delete on public.tasks          for each row execute function private.ping_board();
create trigger members_ping        after insert or update or delete on public.members        for each row execute function private.ping_board();
create trigger labels_ping         after insert or update or delete on public.labels         for each row execute function private.ping_board();
create trigger task_assignees_ping after insert or delete           on public.task_assignees for each row execute function private.ping_board();
create trigger task_labels_ping    after insert or delete           on public.task_labels    for each row execute function private.ping_board();
create trigger comments_ping       after insert or delete           on public.comments       for each row execute function private.ping_board();
