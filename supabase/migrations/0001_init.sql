-- KPI tracker schema. Run once in Supabase > SQL Editor (or `supabase db push`).
-- Every table is private to its owner via Row Level Security (user_id = auth.uid()).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- kpis: what you track and the weekly target for each
-- ---------------------------------------------------------------------------
create table if not exists public.kpis (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slug          text not null check (slug in ('leetcode', 'workout', 'english')),
  name          text not null,
  unit          text not null,
  weekly_target numeric(8,2) not null check (weekly_target > 0),
  log_step      numeric(8,2) not null default 1 check (log_step > 0),
  color         text not null default '#5b5ce6',
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, slug)
);

-- ---------------------------------------------------------------------------
-- weekly_entries: one row per week (week_start is the Sunday) with totals and
-- the Sunday review answers
-- ---------------------------------------------------------------------------
create table if not exists public.weekly_entries (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start          date not null check (extract(dow from week_start) = 0),
  leetcode            numeric(8,2) not null default 0 check (leetcode >= 0),
  workout_hours       numeric(8,2) not null default 0 check (workout_hours >= 0),
  english_sessions    numeric(8,2) not null default 0 check (english_sessions >= 0),
  -- Sunday review: the four reflection questions
  reflect_targets     text,  -- Did I meet my weekly targets?
  reflect_consistency text,  -- What helped me stay consistent, and what got in the way?
  reflect_progress    text,  -- Am I moving closer to my goals? What evidence shows that?
  adjustment          text,  -- What one adjustment will I make next week?
  reviewed_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (user_id, week_start)
);

create index if not exists weekly_entries_user_week_idx
  on public.weekly_entries (user_id, week_start desc);

-- ---------------------------------------------------------------------------
-- daily_logs: optional audit trail of every quick-log tap
-- ---------------------------------------------------------------------------
create table if not exists public.daily_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kpi_slug   text not null check (kpi_slug in ('leetcode', 'workout', 'english')),
  amount     numeric(8,2) not null,
  logged_at  timestamptz not null default now(),
  note       text
);

create index if not exists daily_logs_user_time_idx
  on public.daily_logs (user_id, logged_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists kpis_set_updated_at on public.kpis;
create trigger kpis_set_updated_at
  before update on public.kpis
  for each row execute function public.set_updated_at();

drop trigger if exists weekly_entries_set_updated_at on public.weekly_entries;
create trigger weekly_entries_set_updated_at
  before update on public.weekly_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: only the signed-in owner can see or change their rows
-- ---------------------------------------------------------------------------
alter table public.kpis           enable row level security;
alter table public.weekly_entries enable row level security;
alter table public.daily_logs     enable row level security;

-- kpis
drop policy if exists "kpis_select_own" on public.kpis;
drop policy if exists "kpis_insert_own" on public.kpis;
drop policy if exists "kpis_update_own" on public.kpis;
drop policy if exists "kpis_delete_own" on public.kpis;
create policy "kpis_select_own" on public.kpis
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "kpis_insert_own" on public.kpis
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "kpis_update_own" on public.kpis
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "kpis_delete_own" on public.kpis
  for delete to authenticated using ((select auth.uid()) = user_id);

-- weekly_entries
drop policy if exists "weekly_entries_select_own" on public.weekly_entries;
drop policy if exists "weekly_entries_insert_own" on public.weekly_entries;
drop policy if exists "weekly_entries_update_own" on public.weekly_entries;
drop policy if exists "weekly_entries_delete_own" on public.weekly_entries;
create policy "weekly_entries_select_own" on public.weekly_entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "weekly_entries_insert_own" on public.weekly_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "weekly_entries_update_own" on public.weekly_entries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "weekly_entries_delete_own" on public.weekly_entries
  for delete to authenticated using ((select auth.uid()) = user_id);

-- daily_logs
drop policy if exists "daily_logs_select_own" on public.daily_logs;
drop policy if exists "daily_logs_insert_own" on public.daily_logs;
drop policy if exists "daily_logs_update_own" on public.daily_logs;
drop policy if exists "daily_logs_delete_own" on public.daily_logs;
create policy "daily_logs_select_own" on public.daily_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "daily_logs_insert_own" on public.daily_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "daily_logs_update_own" on public.daily_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "daily_logs_delete_own" on public.daily_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Signed-out (anon) visitors get no table access at all; signed-in users get
-- table access that RLS then narrows to their own rows.
revoke all on public.kpis, public.weekly_entries, public.daily_logs from anon;
grant select, insert, update, delete on public.kpis, public.weekly_entries, public.daily_logs to authenticated;

-- ---------------------------------------------------------------------------
-- log_kpi(): atomic "+1" from the quick-log buttons.
-- Adds `p_amount` to this week's total (creating the row if needed, never going
-- below 0) and records the tap in daily_logs. Runs as the caller, so RLS applies.
-- ---------------------------------------------------------------------------
create or replace function public.log_kpi(
  p_week_start date,
  p_kpi_slug   text,
  p_amount     numeric,
  p_note       text default null
)
returns public.weekly_entries
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.weekly_entries;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if p_kpi_slug not in ('leetcode', 'workout', 'english') then
    raise exception 'Unknown KPI: %', p_kpi_slug using errcode = '22023';
  end if;
  if p_amount is null or abs(p_amount) > 100 then
    raise exception 'Amount out of range' using errcode = '22023';
  end if;

  insert into public.weekly_entries (user_id, week_start)
  values (v_uid, p_week_start)
  on conflict (user_id, week_start) do nothing;

  update public.weekly_entries
     set leetcode         = greatest(0, leetcode         + case when p_kpi_slug = 'leetcode' then p_amount else 0 end),
         workout_hours    = greatest(0, workout_hours    + case when p_kpi_slug = 'workout'  then p_amount else 0 end),
         english_sessions = greatest(0, english_sessions + case when p_kpi_slug = 'english'  then p_amount else 0 end)
   where user_id = v_uid
     and week_start = p_week_start
  returning * into v_row;

  insert into public.daily_logs (user_id, kpi_slug, amount, note)
  values (v_uid, p_kpi_slug, p_amount, p_note);

  return v_row;
end;
$$;

revoke all on function public.log_kpi(date, text, numeric, text) from public, anon;
grant execute on function public.log_kpi(date, text, numeric, text) to authenticated;
