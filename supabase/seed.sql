-- Seed the three weekly habits. Run AFTER supabase/migrations/0002_metrics.sql
-- and AFTER creating your user in Supabase > Authentication > Users.
--
-- If a metric with the same name already exists (including rows copied by
-- 0002), it is left alone. Re-running will not reset a target you changed.
--
-- How to use (pick ONE):
--   A) Paste your user's UID (Authentication > Users > click the user > "User UID")
--      into owner_id below, replacing the zeros.
--   B) Or leave the zeros and put your login email in owner_email; the script
--      looks the id up for you.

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

  -- name, unit, target, step, sort_order
  insert into public.metrics (user_id, name, unit, aggregation, direction, home_cadence, target, weekly_pace, step, sort_order)
  select owner_id, v.name, v.unit, 'sum', 'at_least', 'week', v.target, true, v.step, v.sort_order
  from (
    values
      ('LeetCode',         'problems', 7::numeric, 1::numeric,   1),
      ('Workout',          'hours',    3::numeric, 0.5::numeric, 2),
      ('English speaking', 'sessions', 5::numeric, 1::numeric,   3)
  ) as v(name, unit, target, step, sort_order)
  where not exists (
    select 1 from public.metrics m
    where m.user_id = owner_id and m.name = v.name
  );

  raise notice 'Seeded metrics for user %', owner_id;
end;
$$;
