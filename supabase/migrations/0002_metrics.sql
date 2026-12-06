-- Metrics, dated facts, and weekly reviews.
-- Run this once in Supabase > SQL Editor, after 0001_init.sql.
-- Safe to run again: tables use "if not exists", policies are replaced, and
-- existing KPI rows are copied only when a metric with the same name is missing.
--
-- What it does
--   1. Creates metrics, metric_facts, and weekly_reviews.
--   2. Copies each row in kpis into metrics (home cadence = week).
--   3. Copies each non-zero weekly total into one metric_facts row on that Sunday.
--      daily_logs is NOT copied. Those taps are already included in the weekly total.
--   4. Copies Sunday review text into weekly_reviews.
--   5. Adds set_week_totals(), which the Log page uses to write an adjustment fact.
--
-- The app stops reading kpis, weekly_entries, and daily_logs.
-- After you confirm the numbers on the dashboard, you can drop the old tables
-- with the statements at the bottom of this file.

-- ---------------------------------------------------------------------------
-- metrics: one definition, one target, one home cadence
-- ---------------------------------------------------------------------------
create table if not exists public.metrics (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null,
  unit          text not null,
  aggregation   text not null default 'sum' check (aggregation in ('sum', 'latest')),
  direction     text not null default 'at_least' check (direction in ('at_least', 'at_most')),
  home_cadence  text not null check (home_cadence in ('week', 'month', 'quarter', 'year')),
  target        numeric(12,2) not null check (target > 0),
  weekly_pace   boolean not null default false,
  step          numeric(12,2) not null default 1 check (step > 0),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists metrics_user_idx on public.metrics (user_id, sort_order);

-- ---------------------------------------------------------------------------
-- metric_facts: the only number you write. Week, month, quarter, and year
-- scores are sums (or the latest reading) of facts whose date falls in the window.
-- ---------------------------------------------------------------------------
create table if not exists public.metric_facts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  metric_id    uuid not null references public.metrics (id) on delete cascade,
  occurred_on  date not null,
  amount       numeric(12,2) not null,
  note         text,
  created_at   timestamptz not null default now()
);

create index if not exists metric_facts_metric_day_idx
  on public.metric_facts (user_id, metric_id, occurred_on);

-- ---------------------------------------------------------------------------
-- weekly_reviews: the four Sunday questions, one row per week
-- ---------------------------------------------------------------------------
create table if not exists public.weekly_reviews (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start          date not null check (extract(dow from week_start) = 0),
  reflect_targets     text,
  reflect_consistency text,
  reflect_progress    text,
  adjustment          text,
  reviewed_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (user_id, week_start)
);

drop trigger if exists metrics_set_updated_at on public.metrics;
create trigger metrics_set_updated_at
  before update on public.metrics
  for each row execute function public.set_updated_at();

drop trigger if exists weekly_reviews_set_updated_at on public.weekly_reviews;
create trigger weekly_reviews_set_updated_at
  before update on public.weekly_reviews
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.metrics         enable row level security;
alter table public.metric_facts    enable row level security;
alter table public.weekly_reviews  enable row level security;

drop policy if exists "metrics_select_own" on public.metrics;
drop policy if exists "metrics_insert_own" on public.metrics;
drop policy if exists "metrics_update_own" on public.metrics;
drop policy if exists "metrics_delete_own" on public.metrics;
create policy "metrics_select_own" on public.metrics
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "metrics_insert_own" on public.metrics
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "metrics_update_own" on public.metrics
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "metrics_delete_own" on public.metrics
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "metric_facts_select_own" on public.metric_facts;
drop policy if exists "metric_facts_insert_own" on public.metric_facts;
drop policy if exists "metric_facts_update_own" on public.metric_facts;
drop policy if exists "metric_facts_delete_own" on public.metric_facts;
create policy "metric_facts_select_own" on public.metric_facts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "metric_facts_insert_own" on public.metric_facts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "metric_facts_update_own" on public.metric_facts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "metric_facts_delete_own" on public.metric_facts
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "weekly_reviews_select_own" on public.weekly_reviews;
drop policy if exists "weekly_reviews_insert_own" on public.weekly_reviews;
drop policy if exists "weekly_reviews_update_own" on public.weekly_reviews;
drop policy if exists "weekly_reviews_delete_own" on public.weekly_reviews;
create policy "weekly_reviews_select_own" on public.weekly_reviews
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "weekly_reviews_insert_own" on public.weekly_reviews
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "weekly_reviews_update_own" on public.weekly_reviews
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "weekly_reviews_delete_own" on public.weekly_reviews
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.metrics, public.metric_facts, public.weekly_reviews from anon;
grant select, insert, update, delete on public.metrics, public.metric_facts, public.weekly_reviews to authenticated;

-- ---------------------------------------------------------------------------
-- Copy the old KPI rows. Skipped when those tables are not there yet.
-- ---------------------------------------------------------------------------
do $$
declare
  r    record;
  v_id uuid;
begin
  if to_regclass('public.kpis') is null then
    return;
  end if;

  for r in select * from public.kpis loop
    select id into v_id
    from public.metrics
    where user_id = r.user_id and name = r.name
    limit 1;

    if v_id is null then
      insert into public.metrics (user_id, name, unit, aggregation, direction, home_cadence, target, weekly_pace, step, sort_order)
      values (r.user_id, r.name, r.unit, 'sum', 'at_least', 'week', r.weekly_target, true, r.log_step, r.sort_order)
      returning id into v_id;
    end if;

    if to_regclass('public.weekly_entries') is null then
      continue;
    end if;

    if r.slug = 'leetcode' then
      insert into public.metric_facts (user_id, metric_id, occurred_on, amount, note)
      select e.user_id, v_id, e.week_start, e.leetcode, 'migrated weekly total'
      from public.weekly_entries e
      where e.user_id = r.user_id
        and e.leetcode <> 0
        and not exists (
          select 1 from public.metric_facts f
          where f.metric_id = v_id and f.occurred_on = e.week_start and f.note = 'migrated weekly total'
        );
    elsif r.slug = 'workout' then
      insert into public.metric_facts (user_id, metric_id, occurred_on, amount, note)
      select e.user_id, v_id, e.week_start, e.workout_hours, 'migrated weekly total'
      from public.weekly_entries e
      where e.user_id = r.user_id
        and e.workout_hours <> 0
        and not exists (
          select 1 from public.metric_facts f
          where f.metric_id = v_id and f.occurred_on = e.week_start and f.note = 'migrated weekly total'
        );
    elsif r.slug = 'english' then
      insert into public.metric_facts (user_id, metric_id, occurred_on, amount, note)
      select e.user_id, v_id, e.week_start, e.english_sessions, 'migrated weekly total'
      from public.weekly_entries e
      where e.user_id = r.user_id
        and e.english_sessions <> 0
        and not exists (
          select 1 from public.metric_facts f
          where f.metric_id = v_id and f.occurred_on = e.week_start and f.note = 'migrated weekly total'
        );
    end if;
  end loop;
end;
$$;

do $$
begin
  if to_regclass('public.weekly_entries') is null then
    return;
  end if;

  insert into public.weekly_reviews (
    user_id, week_start, reflect_targets, reflect_consistency, reflect_progress, adjustment, reviewed_at
  )
  select
    user_id, week_start, reflect_targets, reflect_consistency, reflect_progress, adjustment, reviewed_at
  from public.weekly_entries
  where coalesce(reflect_targets, reflect_consistency, reflect_progress, adjustment) is not null
     or reviewed_at is not null
  on conflict (user_id, week_start) do nothing;
end;
$$;

-- ---------------------------------------------------------------------------
-- set_metric_week_total: make the Sunday–Saturday sum equal `p_total` by inserting
-- one adjustment on Wednesday. Wednesday sits in the calendar month that contains
-- most of a Sunday-start week. A "latest" metric instead writes the reading on
-- Saturday so it is the last value in that week.
-- ---------------------------------------------------------------------------
create or replace function public.set_metric_week_total(
  p_metric_id  uuid,
  p_week_start date,
  p_total      numeric
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_agg       text;
  v_sum       numeric;
  v_delta     numeric;
  v_latest    numeric;
  v_wednesday date := p_week_start + 3;
  v_saturday  date := p_week_start + 6;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if extract(dow from p_week_start) <> 0 then
    raise exception 'Week must start on Sunday' using errcode = '22023';
  end if;
  if p_total is null or p_total < 0 or p_total > 9999 then
    raise exception 'Total out of range' using errcode = '22023';
  end if;

  select aggregation into v_agg
  from public.metrics
  where id = p_metric_id and user_id = v_uid;
  if v_agg is null then
    raise exception 'Unknown metric' using errcode = '22023';
  end if;

  if v_agg = 'latest' then
    select amount into v_latest
    from public.metric_facts
    where user_id = v_uid
      and metric_id = p_metric_id
      and occurred_on >= p_week_start
      and occurred_on < p_week_start + 7
    order by occurred_on desc, created_at desc
    limit 1;
    if v_latest is not null and v_latest = p_total then
      return;
    end if;
    insert into public.metric_facts (user_id, metric_id, occurred_on, amount, note)
    values (v_uid, p_metric_id, v_saturday, p_total, 'set week total');
    return;
  end if;

  select coalesce(sum(amount), 0) into v_sum
  from public.metric_facts
  where user_id = v_uid
    and metric_id = p_metric_id
    and occurred_on >= p_week_start
    and occurred_on < p_week_start + 7;

  v_delta := round(p_total - v_sum, 2);
  if v_delta = 0 then
    return;
  end if;

  insert into public.metric_facts (user_id, metric_id, occurred_on, amount, note)
  values (v_uid, p_metric_id, v_wednesday, v_delta, 'set week total');
end;
$$;

-- One transaction for every metric on the Log page.
create or replace function public.set_week_totals(
  p_week_start date,
  p_items      jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_item record;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Expected a list of totals' using errcode = '22023';
  end if;

  for v_item in
    select * from jsonb_to_recordset(p_items) as x(metric_id uuid, total numeric)
  loop
    perform public.set_metric_week_total(v_item.metric_id, p_week_start, v_item.total);
  end loop;
end;
$$;

revoke all on function public.set_metric_week_total(uuid, date, numeric) from public, anon;
revoke all on function public.set_week_totals(date, jsonb) from public, anon;
grant execute on function public.set_metric_week_total(uuid, date, numeric) to authenticated;
grant execute on function public.set_week_totals(date, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Optional, after the dashboard shows the same numbers as before.
-- The + buttons no longer use log_kpi().
-- ---------------------------------------------------------------------------
-- drop function if exists public.log_kpi(date, text, numeric, text);
-- drop table if exists public.daily_logs;
-- drop table if exists public.weekly_entries;
-- drop table if exists public.kpis;
