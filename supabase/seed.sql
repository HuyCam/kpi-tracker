-- Seed your three KPIs. Run AFTER 0001_init.sql and AFTER creating your user in
-- Supabase > Authentication > Users.
--
-- How to use (pick ONE):
--   A) Paste your user's UID (Authentication > Users > click the user > "User UID")
--      into owner_id below, replacing the zeros.
--   B) Or leave the zeros and put your login email in owner_email; the script
--      looks the id up for you.
-- Safe to run more than once: it updates the existing rows instead of duplicating.

do $$
declare
  owner_id    uuid := '00000000-0000-0000-0000-000000000000';  -- <- A) paste your User UID here
  owner_email text := 'you@example.com';                        -- <- B) or your login email here
begin
  if owner_id = '00000000-0000-0000-0000-000000000000' then
    select id into owner_id from auth.users where lower(email) = lower(owner_email) limit 1;
  end if;

  if owner_id is null or not exists (select 1 from auth.users where id = owner_id) then
    raise exception 'User not found. Create the user in Authentication > Users first, then set owner_id or owner_email in this script.';
  end if;

  insert into public.kpis (user_id, slug, name, unit, weekly_target, log_step, color, sort_order)
  values
    (owner_id, 'leetcode', 'LeetCode',         'problems', 7, 1,   '#5b5ce6', 1),
    (owner_id, 'workout',  'Workout',          'hours',    3, 0.5, '#0e9f6e', 2),
    (owner_id, 'english',  'English speaking', 'sessions', 5, 1,   '#d97706', 3)
  on conflict (user_id, slug) do update
    set name          = excluded.name,
        unit          = excluded.unit,
        weekly_target = excluded.weekly_target,
        log_step      = excluded.log_step,
        color         = excluded.color,
        sort_order    = excluded.sort_order;

  raise notice 'Seeded KPIs for user %', owner_id;
end;
$$;
