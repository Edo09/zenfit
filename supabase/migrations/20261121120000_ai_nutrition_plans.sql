-- ==========================================================================
-- Self-made nutrition plans: a client builds their own plan with AI.
--
-- Until now a nutrition plan could only come from a coach. Clients had
-- select-only RLS on nutrition_plans, save_nutrition_plan() requires
-- is_coach(), and nutrition_plans.source only allowed 'coach'. The Zyron app
-- now lets a client generate a plan with AI, review it, and save it. This
-- migration is the whole server side of that:
--
--   1. nutrition_plans.source also allows 'ai'.
--   2. save_my_nutrition_plan(header, targets, meals): the one door a client
--      has for writing a plan, and only ever THEIR OWN, only ever source 'ai'.
--      It is SECURITY DEFINER instead of opening INSERT/UPDATE policies on five
--      tables, so a client can't write anything the function doesn't build.
--   3. A delete policy so a client can remove their own 'ai' plan (the child
--      tables go with it by ON DELETE CASCADE).
--
-- A COACH'S PLAN ALWAYS WINS. The single-active trigger from
-- 20260807120000_nutrition_plans.sql archives a client's other active plan when
-- a new one goes active, so saving an AI plan over a coach's would silently
-- retire it. The function refuses instead ('coach_plan_active'). In the other
-- direction nothing changes: when a coach assigns a plan, the trigger archives
-- the client's AI plan, which is the behaviour we want.
--
-- Replacing an AI plan archives the old one; only the three most recent
-- archived AI plans per client are kept.
--
-- SHARED PROJECT: Zyron and Hokage run on one Supabase project (see
-- 20260826120000_zyron_app_scope.sql), so this applies to both. It is additive:
-- no Hokage code path writes an 'ai' plan, a Hokage coach saving or assigning
-- plans is unaffected, and the Hokage client app, which reads a client's active
-- plan by user_id, would simply render an 'ai' plan like any other.
--
-- Additive, idempotent, drift-safe. Run in the Supabase SQL editor:
-- https://supabase.com/dashboard/project/_/sql  (the user applies SQL there,
-- not via `supabase db push`).
-- ==========================================================================

begin;

-- 1) source: 'coach' | 'ai' ---------------------------------------------------
--    The original check was inline, so its name is generated. Find it by what it
--    says rather than guessing, drop it, and add one with a stable name (so this
--    file can run again).
do $$
declare
  c record;
begin
  for c in
    select conname
      from pg_constraint
     where conrelid = 'public.nutrition_plans'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%source%'
       and pg_get_constraintdef(oid) ilike '%coach%'
  loop
    execute format('alter table public.nutrition_plans drop constraint %I', c.conname);
  end loop;
end
$$;

alter table public.nutrition_plans
  add constraint nutrition_plans_source_check check (source in ('coach', 'ai'));

-- 2) save_my_nutrition_plan ---------------------------------------------------
--    Takes the same JSON the coach panel saves (header, targets, meals ->
--    options -> items), builds the whole graph in one transaction, and returns
--    the new plan's id. Errors the app tells apart by message:
--      sign_in_required   no auth.uid()
--      invalid_plan       the JSON is the wrong shape or over the size limits
--      coach_plan_active  the client already has a coach's plan running
--    Anything else (a CHECK constraint, a bad number) surfaces as itself.
--
--    Nothing here trusts the caller: user_id is auth.uid(), source is 'ai',
--    assigned_by is null, start_date is today (the start-date guard rejects the
--    past for API writers), slot_index and sort_order are counted here, and
--    every text is trimmed and capped.
create or replace function public.save_my_nutrition_plan(
  p_header  jsonb,
  p_targets jsonb,
  p_meals   jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_name      text;
  v_plan_id   uuid;
  v_meal      jsonb;
  v_meal_id   uuid;
  v_option    jsonb;
  v_option_id uuid;
  v_slot      int := 0;
  v_items     int;
begin
  if v_uid is null then
    raise exception 'sign_in_required' using errcode = '42501';
  end if;

  -- Shape and size. A client can call this directly with anything, so bound
  -- it. Checked one at a time: jsonb_array_length() raises on a non-array.
  if jsonb_typeof(p_header) is distinct from 'object'
     or jsonb_typeof(p_meals) is distinct from 'array' then
    raise exception 'invalid_plan' using errcode = '22023';
  end if;
  if p_targets is not null and jsonb_typeof(p_targets) is distinct from 'array' then
    raise exception 'invalid_plan' using errcode = '22023';
  end if;
  if jsonb_array_length(p_meals) not between 1 and 10
     or jsonb_array_length(coalesce(p_targets, '[]'::jsonb)) > 2 then
    raise exception 'invalid_plan' using errcode = '22023';
  end if;

  v_name := left(btrim(coalesce(p_header->>'name', '')), 80);
  if v_name = '' then
    raise exception 'invalid_plan' using errcode = '22023';
  end if;

  -- A coach's plan always wins (see the header).
  if exists (select 1
               from public.nutrition_plans
              where user_id = v_uid
                and status = 'active'
                and source = 'coach') then
    raise exception 'coach_plan_active' using errcode = 'P0001';
  end if;

  -- Retire the previous AI plan, then keep only the three newest archived.
  update public.nutrition_plans
     set status = 'archived', updated_at = now()
   where user_id = v_uid and source = 'ai' and status = 'active';

  delete from public.nutrition_plans
   where user_id = v_uid
     and source = 'ai'
     and status = 'archived'
     and id not in (select id
                      from public.nutrition_plans
                     where user_id = v_uid and source = 'ai' and status = 'archived'
                     order by updated_at desc
                     limit 3);

  insert into public.nutrition_plans
    (user_id, assigned_by, source, name, description, focus, duration_weeks,
     start_date, status, day_cycling, notes, is_template)
  values
    (v_uid, null, 'ai', v_name,
     nullif(left(btrim(coalesce(p_header->>'description', '')), 400), ''),
     nullif(left(btrim(coalesce(p_header->>'focus', '')), 160), ''),
     null,                                   -- open-ended: no week counter
     current_date, 'active',
     coalesce((p_header->>'day_cycling')::boolean, false),
     nullif(left(btrim(coalesce(p_header->>'notes', '')), 1200), ''),
     false)
  returning id into v_plan_id;

  insert into public.nutrition_plan_targets
    (plan_id, day_type, kcal_min, kcal_max, protein_min_g, protein_max_g,
     carbs_min_g, carbs_max_g, fat_min_g, fat_max_g)
  select v_plan_id,
         coalesce(nullif(t->>'day_type', ''), 'both'),
         nullif(t->>'kcal_min', '')::int,
         nullif(t->>'kcal_max', '')::int,
         nullif(t->>'protein_min_g', '')::numeric,
         nullif(t->>'protein_max_g', '')::numeric,
         nullif(t->>'carbs_min_g', '')::numeric,
         nullif(t->>'carbs_max_g', '')::numeric,
         nullif(t->>'fat_min_g', '')::numeric,
         nullif(t->>'fat_max_g', '')::numeric
    from jsonb_array_elements(coalesce(p_targets, '[]'::jsonb)) as t;

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    v_slot := v_slot + 1;

    if jsonb_typeof(v_meal) is distinct from 'object'
       or jsonb_typeof(v_meal->'options') is distinct from 'array' then
      raise exception 'invalid_plan' using errcode = '22023';
    end if;
    if jsonb_array_length(v_meal->'options') not between 1 and 6 then
      raise exception 'invalid_plan' using errcode = '22023';
    end if;

    insert into public.nutrition_plan_meals
      (plan_id, slot_index, label, meal_type, time_hint, applies_to, is_optional,
       notes, sort_order)
    values (v_plan_id, v_slot,
        nullif(left(btrim(coalesce(v_meal->>'label', '')), 80), ''),
        coalesce(nullif(v_meal->>'meal_type', ''), 'snack'),
        nullif(left(btrim(coalesce(v_meal->>'time_hint', '')), 120), ''),
        coalesce(nullif(v_meal->>'applies_to', ''), 'both'),
        coalesce((v_meal->>'is_optional')::boolean, false),
        nullif(left(btrim(coalesce(v_meal->>'notes', '')), 500), ''),
        v_slot)
    returning id into v_meal_id;

    for v_option in select * from jsonb_array_elements(v_meal->'options')
    loop
      if jsonb_typeof(v_option) is distinct from 'object'
         or jsonb_typeof(v_option->'items') is distinct from 'array' then
        raise exception 'invalid_plan' using errcode = '22023';
      end if;
      if jsonb_array_length(v_option->'items') not between 1 and 20 then
        raise exception 'invalid_plan' using errcode = '22023';
      end if;

      insert into public.nutrition_plan_options (plan_meal_id, label, notes, sort_order)
      values (v_meal_id,
          nullif(left(btrim(coalesce(v_option->>'label', '')), 80), ''),
          nullif(left(btrim(coalesce(v_option->>'notes', '')), 400), ''),
          coalesce((v_option->>'sort_order')::int, 0))
      returning id into v_option_id;

      insert into public.nutrition_plan_option_items (option_id, name, day_type, sort_order)
      select v_option_id,
             left(btrim(i.item->>'name'), 200),
             coalesce(nullif(i.item->>'day_type', ''), 'both'),
             i.ord::int
        from jsonb_array_elements(v_option->'items') with ordinality as i(item, ord)
       where coalesce(btrim(i.item->>'name'), '') <> '';

      get diagnostics v_items = row_count;
      if v_items = 0 then
        raise exception 'invalid_plan' using errcode = '22023';
      end if;
    end loop;
  end loop;

  return v_plan_id;
end;
$$;

revoke all     on function public.save_my_nutrition_plan(jsonb, jsonb, jsonb) from public;
grant  execute on function public.save_my_nutrition_plan(jsonb, jsonb, jsonb) to authenticated;

-- 3) Delete your own AI plan --------------------------------------------------
--    DELETE was already granted to `authenticated` on the table; the policy is
--    what scopes it. There is still no INSERT or UPDATE policy for clients:
--    writing goes through the function above.
grant delete on public.nutrition_plans to authenticated;

drop policy if exists "client deletes own ai nutrition_plans" on public.nutrition_plans;
create policy "client deletes own ai nutrition_plans" on public.nutrition_plans for delete
  using (user_id = auth.uid() and source = 'ai');

commit;

-- Verify:
--   select source, status, count(*) from public.nutrition_plans group by 1, 2;
--   select pg_get_constraintdef(oid) from pg_constraint
--    where conrelid = 'public.nutrition_plans'::regclass and conname = 'nutrition_plans_source_check';
--   select proname, prosecdef from pg_proc where proname = 'save_my_nutrition_plan';
--   select polname from pg_policy where polrelid = 'public.nutrition_plans'::regclass;
