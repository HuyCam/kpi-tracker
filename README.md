# Weekly KPIs

A personal, single-user KPI tracker for the Nov 2026 – Feb 2027 plan:

| KPI | Weekly target | 12 weeks (80%) | 16 weeks (80%) |
| --- | --- | --- | --- |
| LeetCode | 7 problems | 84 (68) | 112 (90) |
| Workout | 3 hours | 36 (29) | 48 (39) |
| English speaking | 5 sessions | 60 (48) | 80 (64) |

**Stack:** Next.js 16 (App Router, TypeScript) · Supabase (Postgres + Auth + Row Level Security) · plain CSS · deployed on Vercel · installable as a PWA.

**Pages**

- **Dashboard** (`/`): this week's progress rings with quick-log buttons, period progress against the 12- and 16-week targets with 80% pace markers, a weekly trend chart per KPI, the streak (consecutive weeks with every KPI at 80% or more), and this week's Sunday review.
- **Log** (`/log`): set the exact totals for any week.
- **Review** (`/review`): the four Sunday reflection questions, saved per week.
- **History** (`/history`): every past week with its numbers and reflection.
- **Login** (`/login`): password only. Every other route requires you to be signed in.

---

## Setup

Do these in order. It takes about 15 minutes.

### 1. Create a Supabase project

1. Sign in at [supabase.com](https://supabase.com) and click **New project**. The free plan is enough.
2. Pick a name (e.g. `kpi-tracker`), a database password (save it in your password manager; the app doesn't use it), and the region closest to you (e.g. *East US* or *Central US*).
3. Wait for the project to finish provisioning.

### 2. Run the migration

1. Open **SQL Editor** → **New query**.
2. Paste the whole of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) and click **Run**.
3. You should see "Success. No rows returned." This creates the `kpis`, `weekly_entries`, and `daily_logs` tables, turns on Row Level Security with "only my own rows" policies, and adds the `log_kpi()` function the +1 buttons use. Running it again is harmless.

### 3. Lock down sign-ups

In **Authentication**:

1. **Sign In / Providers** (called **Providers** or **Settings** in older dashboards): turn **off** "Allow new users to sign up". Nobody else can create an account.
2. **Email** provider: turn **off** "Confirm email". You'll create your user by hand, so no email ever gets sent.

### 4. Create your one user

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. **Email:** any address you like. It doesn't have to be a real inbox (e.g. `huy@kpi.local`). You'll put this same email in `NEXT_PUBLIC_OWNER_EMAIL`.
3. **Password:** a **new** password just for this app. Don't reuse your email or any other password. This is the only thing you'll type on the login screen.
4. Tick **Auto Confirm User** if you see it, then click **Create user**.
5. Click the new user and copy the **User UID**. You need it in the next step.

### 5. Seed your KPIs

1. Open [`supabase/seed.sql`](supabase/seed.sql) and do **one** of these:
   - replace `00000000-0000-0000-0000-000000000000` with your **User UID**, **or**
   - replace `you@example.com` with the email from step 4.
2. Paste it into a new **SQL Editor** query and **Run**. You should see `Seeded KPIs for user …` under *Messages*.

The script can be re-run. To change a weekly target later, edit the row in **Table Editor → kpis**. The 12/16-week targets and the 80% marks are calculated from the weekly target, rounded up.

> If you skip seeding, the app still works using the default targets and shows a reminder banner.

### 6. Fill in `.env.local`

```bash
cp .env.example .env.local
```

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → Data API** (or **API**): *Project URL*, like `https://abcd1234.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project Settings → API Keys**: the **anon public** key, or the newer **publishable** key (`sb_publishable_…`). **Never** use the `service_role` or secret key. |
| `NEXT_PUBLIC_OWNER_EMAIL` | The email from step 4 |
| `NEXT_PUBLIC_PERIOD_START` | First Sunday of the plan, `YYYY-MM-DD` (default `2026-11-08`). Weeks run Sunday–Saturday. A date that isn't a Sunday snaps back to the Sunday before. |
| `NEXT_PUBLIC_TIME_ZONE` | Optional. Decides which week "today" is in (default `America/Chicago`). Vercel's servers run in UTC, so set this to your zone. |

The anon or publishable key is designed to be public. It ships to the browser in every Supabase app. Your data is protected by your password plus Row Level Security in the database, not by hiding the key. `.env.local` is git-ignored anyway.

### 7. Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>, enter your password, and you're in.

Other scripts: `npm run build` (production build), `npm run lint`, `npm run typecheck`.

### 8. Deploy to Vercel

1. Push this folder to a **private** GitHub repo:
   ```bash
   git remote add origin git@github.com:<you>/kpi-tracker.git
   git push -u origin main
   ```
2. At [vercel.com/new](https://vercel.com/new), **import** the repo. The framework is detected as Next.js, so leave the build settings alone.
3. Under **Environment Variables**, add the same variables as `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_OWNER_EMAIL`, `NEXT_PUBLIC_PERIOD_START`, `NEXT_PUBLIC_TIME_ZONE`).
4. Click **Deploy**. Vercel then redeploys on every push to `main`.
5. If you change an environment variable later, **redeploy**. `NEXT_PUBLIC_*` values are baked in at build time.

### 9. Install it on your phone

Open your Vercel URL (e.g. `https://kpi-tracker-xxxx.vercel.app`) on your phone and sign in once.

- **iPhone (Safari):** tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** tap **Install app** when prompted, or **⋮ menu → Install app** (or **Add to Home screen**).

It opens full screen with its own icon. Your session is remembered, so you won't need to sign in every time.

---

## How it works

- **Auth.** The login form sends `NEXT_PUBLIC_OWNER_EMAIL` plus the password you type to Supabase Auth. Session cookies are handled by `@supabase/ssr`. `proxy.ts` (Next.js 16's new name for `middleware.ts`) refreshes the session on every request and redirects anyone signed out to `/login`.
- **Security.** Every table has RLS policies `user_id = auth.uid()` for select, insert, update, and delete. Signed-out (`anon`) requests have no table access at all. Even with your URL and anon key, nobody can read or write your rows without your password.
- **Data model.**
  - `kpis`: slug, name, unit, `weekly_target`, `log_step` (how much one tap adds), color, and sort order.
  - `weekly_entries`: one row per `(user_id, week_start)`, where `week_start` must be a Sunday. It holds `leetcode`, `workout_hours`, `english_sessions`, the four review answers (`reflect_targets`, `reflect_consistency`, `reflect_progress`, `adjustment`), and `reviewed_at`.
  - `daily_logs`: an audit trail of every quick-log tap (KPI, amount, time).
- **Quick log.** The +1 buttons call the `log_kpi()` Postgres function, which adds to this week's total atomically and records the tap in `daily_logs`.
- **Streak.** Consecutive weeks, counting back from now, where every KPI hit at least 80% of its weekly target. The current week adds to the streak once it qualifies, but an unfinished week never breaks it.
- **PWA.** `app/manifest.ts` serves the web app manifest, and `public/sw.js` is a small service worker. It caches icons, fonts, and build assets, always fetches pages live, and shows `offline.html` when there's no connection. Supabase data is never cached. Icons are made by `scripts/generate-icons.mjs` from `scripts/icon.svg`.

## Roadmap / TODO

- **Push reminders** ("Log today's workout", "Sunday review time"). See the `TODO(push)` note in `public/sw.js`. This needs VAPID keys, a `push_subscriptions` table, push handlers in the service worker, and a scheduled sender (Supabase Edge Function cron or Vercel Cron). On iPhone it needs iOS 16.4+ and the app installed to the Home Screen.

## Project layout

```
app/
  (app)/            signed-in pages: dashboard, log, review, history (+ shared layout)
  login/            password-only login page and server action
  actions.ts        server actions: quick log, save week, save review, sign out
  manifest.ts       PWA manifest
  globals.css       design system, ported from the approved mockup
components/         UI pieces (rings, period bars, trend chart, forms, nav)
lib/                config, date/week math, KPI targets, stats, Supabase clients
proxy.ts            auth guard (Next.js 16 "proxy", formerly middleware)
public/             fonts, icons, service worker, offline page
supabase/
  migrations/0001_init.sql
  seed.sql
```
