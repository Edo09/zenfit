-- ==========================================================================
-- Per-user quota for the ai-complete Edge Function (Zyron's AI: meal
-- estimates from a name or a photo, the AI routine generator, the weekly
-- progress insight).
--
-- The model keys live only in the function, but any signed-in client can
-- still call it; this caps what one account can spend. One row = one
-- accepted request. The function calls take_ai_quota() with the caller's
-- JWT before every model call and answers 429 when it returns false.
--
-- ai_requests has RLS on, no policies and no grants for clients: they cannot
-- read, forge or delete rows. Two security-definer functions touch it:
--   take_ai_quota()            acts for auth.uid(), the caller, and prunes
--                              that user's rows older than a day. A client
--                              calling it directly only uses up their own
--                              quota.
--   refund_ai_quota_for(uuid)  service_role ONLY. ai-complete calls it when
--                              the model call fails (providers down, key
--                              missing), so an outage doesn't use up quota.
--                              It must stay out of clients' reach: a client
--                              could otherwise refund every request and never
--                              run out. Removes the user's newest request
--                              from the last 10 minutes, the one the failed
--                              call took (a concurrent call's row is
--                              interchangeable: only the count matters).
--
-- Limits: 30 requests per hour, 100 per day, per user. To change them,
-- replace take_ai_quota() with new constants.
--
-- Same quota as Hokage's (20260926140000_ai_request_quota.sql, plus the
-- service-role refund Hokage later moved to), without its meal-registration
-- pieces. Hokage's earlier client-callable refund_ai_quota() is deliberately
-- not ported: it is exactly the hole described above.
--
-- Additive, idempotent. Run in the SQL editor of the ZYRON project before
-- deploying ai-complete (the function refuses every request until this
-- exists).
-- ==========================================================================

begin;

create table if not exists public.ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_requests_user_created
  on public.ai_requests(user_id, created_at);

alter table public.ai_requests enable row level security;
revoke all on public.ai_requests from anon, authenticated;

create or replace function public.take_ai_quota()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_last_hour int;
  v_last_day  int;
begin
  if v_uid is null then
    return false;
  end if;

  -- One user's concurrent calls take turns, so a burst can't overshoot.
  perform pg_advisory_xact_lock(hashtext('ai_quota:' || v_uid::text));

  delete from public.ai_requests
   where user_id = v_uid and created_at < now() - interval '1 day';

  select count(*) filter (where created_at > now() - interval '1 hour'), count(*)
    into v_last_hour, v_last_day
    from public.ai_requests
   where user_id = v_uid;

  if v_last_hour >= 30 or v_last_day >= 100 then
    return false;
  end if;

  insert into public.ai_requests (user_id) values (v_uid);
  return true;
end;
$$;

create or replace function public.refund_ai_quota_for(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if p_user_id is null then
    return false;
  end if;

  select id into v_id
    from public.ai_requests
   where user_id = p_user_id
     and created_at > now() - interval '10 minutes'
   order by created_at desc, id desc
   limit 1;

  if v_id is null then
    return false;
  end if;

  delete from public.ai_requests where id = v_id;
  return true;
end;
$$;

revoke all     on function public.take_ai_quota() from public, anon;
grant  execute on function public.take_ai_quota() to authenticated;

revoke all     on function public.refund_ai_quota_for(uuid) from public, anon, authenticated;
grant  execute on function public.refund_ai_quota_for(uuid) to service_role;

-- PostgREST: pick up the new functions (sent on commit).
notify pgrst, 'reload schema';

commit;

-- Verify:
--   select proname from pg_proc
--    where proname in ('take_ai_quota', 'refund_ai_quota_for');                       -- 2 rows
--   select has_function_privilege('authenticated', 'public.take_ai_quota()', 'execute');            -- true
--   select has_function_privilege('authenticated', 'public.refund_ai_quota_for(uuid)', 'execute');  -- false
--   select has_function_privilege('service_role',  'public.refund_ai_quota_for(uuid)', 'execute');  -- true
--   select has_table_privilege('authenticated', 'public.ai_requests', 'select');                    -- false
